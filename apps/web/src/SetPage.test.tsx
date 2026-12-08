// @vitest-environment jsdom
import type { SetCard } from "@mtg-vault/shared";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { fetchSets, fetchSetCards, fetchPrintings, fetchMe } = vi.hoisted(() => ({ fetchSets: vi.fn(), fetchSetCards: vi.fn(), fetchPrintings: vi.fn(), fetchMe: vi.fn() }));
vi.mock("./api", () => ({ fetchSets, fetchSetCards, fetchPrintings }));
vi.mock("./auth", () => ({ fetchMe }));

import { PAGE_SIZE, SetPage } from "./SetPage";
import { renderPage } from "./test-utils";

const card = (over: Partial<SetCard>): SetCard => ({
  printingId: "p1",
  oracleId: "o1",
  name: "Card",
  flavorName: null,
  collectorNumber: "1",
  lang: "en",
  rarity: "common",
  typeLine: "Instant",
  manaCost: null,
  cmc: 1,
  oracleText: null,
  colorIdentity: [],
  image: { small: "s", normal: "n", artCrop: "a" },
  ...over,
});
const cards = [
  card({ printingId: "b", oracleId: "ob", name: "Season of Loss", collectorNumber: "112", rarity: "rare", typeLine: "Sorcery", colorIdentity: ["B"] }),
  card({ printingId: "a", oracleId: "oa", name: "Salvation Swan", collectorNumber: "28", typeLine: "Creature — Bird", colorIdentity: ["W"], image: { small: "swan-s", normal: "swan-n", artCrop: "swan-a" } }),
];
const render = () => renderPage(<SetPage />, { path: "/sets/blb", route: "/sets/$code" });
const names = () => screen.getAllByRole("button", { name: /up close$/ }).map((b) => b.getAttribute("aria-label"));

beforeEach(() => {
  localStorage.clear();
  fetchMe.mockResolvedValue(null);
  fetchSets.mockResolvedValue([{ code: "blb", name: "Bloomburrow", setType: "expansion", releasedAt: "2024-08-02", count: 2, iconSvgUri: null }]);
  fetchSetCards.mockResolvedValue(cards);
  fetchPrintings.mockResolvedValue([]);
});

describe("SetPage", () => {
  it("shows the art of the set in number order, and the cards when asked, remembering it", async () => {
    const first = render();
    expect(await screen.findByRole("heading", { name: "Bloomburrow" })).toBeInTheDocument();
    expect(names()).toEqual(["See Salvation Swan up close", "See Season of Loss up close"]);
    const swan = () => screen.getByRole("button", { name: "See Salvation Swan up close" }).querySelector("img");
    expect(swan()).toHaveAttribute("src", "swan-a");
    await userEvent.click(screen.getByRole("button", { name: "Cards" }));
    expect(swan()).toHaveAttribute("src", "swan-s");
    first.unmount();
    render();
    expect(await screen.findByRole("button", { name: "Cards" })).toHaveAttribute("aria-pressed", "true");
  });

  it("searches, filters, sorts and clears", async () => {
    render();
    await screen.findByText("Salvation Swan");
    await userEvent.type(screen.getByLabelText("Search in this set"), "bird");
    expect(names()).toEqual(["See Salvation Swan up close"]);
    expect(screen.getByRole("status")).toHaveTextContent("1 of 2 cards");
    await userEvent.click(screen.getByRole("button", { name: "Clear filters" }));

    await userEvent.click(screen.getByRole("button", { name: "Filters" }));
    await userEvent.click(within(screen.getByRole("group", { name: "Rarity" })).getByRole("button", { name: "Rare" }));
    expect(names()).toEqual(["See Season of Loss up close"]);
    await userEvent.click(within(screen.getByRole("group", { name: "Colors" })).getByRole("button", { name: /White/ }));
    expect(screen.getByRole("status")).toHaveTextContent("No card in this set matches.");
    await userEvent.click(screen.getByRole("button", { name: "Clear filters" }));

    await userEvent.selectOptions(screen.getByLabelText("Sort by"), "rarity");
    expect(names()).toEqual(["See Season of Loss up close", "See Salvation Swan up close"]);
  });

  it("opens a card up close, moves between them with the arrows and closes with Escape", async () => {
    render();
    await userEvent.click(await screen.findByRole("button", { name: "See Salvation Swan up close" }));
    expect(screen.getByRole("dialog", { name: "Salvation Swan" })).toBeInTheDocument();
    await userEvent.keyboard("{ArrowRight}");
    expect(screen.getByRole("dialog", { name: "Season of Loss" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Next card" }));
    expect(screen.getByRole("dialog", { name: "Salvation Swan" })).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("shows a big set a page at a time", async () => {
    fetchSetCards.mockResolvedValue(Array.from({ length: PAGE_SIZE + 5 }, (_, i) => card({ printingId: `p${i}`, name: `Card ${i}`, collectorNumber: String(i) })));
    render();
    await screen.findByText("Card 0");
    expect(names()).toHaveLength(PAGE_SIZE);
    await userEvent.click(screen.getByRole("button", { name: "Show more" }));
    expect(names()).toHaveLength(PAGE_SIZE + 5);
  });
});
