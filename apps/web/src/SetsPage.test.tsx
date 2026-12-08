// @vitest-environment jsdom
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

const { fetchSets } = vi.hoisted(() => ({ fetchSets: vi.fn() }));
vi.mock("./api", () => ({ fetchSets }));

import { SetsPage } from "./SetsPage";
import { renderPage } from "./test-utils";

const set = (code: string, name: string, setType = "expansion") => ({ code, name, setType, releasedAt: "2024-08-02", count: 12, iconSvgUri: null });

describe("SetsPage", () => {
  it("shows the main sets, and finds any set by name whatever its kind", async () => {
    fetchSets.mockResolvedValue([set("blb", "Bloomburrow"), set("tblb", "Bloomburrow Tokens", "token"), set("fic", "Final Fantasy Commander", "commander")]);
    renderPage(<SetsPage />, { path: "/sets" });
    expect(await screen.findByRole("link", { name: /Bloomburrow\s*BLB · 2024 · 12 cards/ })).toBeInTheDocument();
    expect(screen.queryByText("Bloomburrow Tokens")).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Commander" }));
    expect(screen.getByText("Final Fantasy Commander")).toBeInTheDocument();
    expect(screen.queryByText("Bloomburrow")).not.toBeInTheDocument();

    await userEvent.type(screen.getByLabelText("Search sets"), "bloom");
    expect(screen.getByText("Bloomburrow Tokens")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("2 sets");
  });

  it("says why the sets could not be loaded", async () => {
    fetchSets.mockRejectedValue(new Error("Could not load the sets (500)"));
    renderPage(<SetsPage />, { path: "/sets" });
    expect(await screen.findByText(/could not be loaded: .*500/)).toBeInTheDocument();
  });
});
