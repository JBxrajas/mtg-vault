import { describe, expect, it } from "vitest";
import { emptySetFilters, filterSetCards, filterSets, inSetKind, setCodeParamSchema, sortSetCards, type SetCard, type SetSummary } from "./sets.js";

const set = (over: Partial<SetSummary>): SetSummary => ({ code: "blb", name: "Bloomburrow", setType: "expansion", releasedAt: "2024-08-02", count: 10, iconSvgUri: null, ...over });
const card = (over: Partial<SetCard>): SetCard => ({
  printingId: "p",
  oracleId: "o",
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
  image: null,
  ...over,
});

describe("sets", () => {
  it("sorts set types into kinds, leaving promos and tokens out of the main ones", () => {
    expect(inSetKind("expansion", "main")).toBe(true);
    expect(inSetKind("token", "main")).toBe(false);
    expect(inSetKind("token", "extra")).toBe(true);
    expect(inSetKind("draft_innovation", "masters")).toBe(true);
    expect(inSetKind("box", "special")).toBe(true);
    expect(inSetKind("commander", "special")).toBe(false);
    expect(inSetKind("promo", "all")).toBe(true);
  });

  it("finds sets by name, code or year", () => {
    const all = [set({}), set({ code: "fin", name: "Final Fantasy", releasedAt: "2025-06-13" })];
    expect(filterSets(all, "bloom", "main").map((s) => s.code)).toEqual(["blb"]);
    expect(filterSets(all, "FIN", "main").map((s) => s.code)).toEqual(["fin"]);
    expect(filterSets(all, "2024", "main").map((s) => s.code)).toEqual(["blb"]);
    expect(filterSets(all, "", "commander")).toEqual([]);
  });

  it("accepts only plain set codes", () => {
    expect(setCodeParamSchema.safeParse({ code: "blb" }).success).toBe(true);
    expect(setCodeParamSchema.safeParse({ code: "a'; --" }).success).toBe(false);
  });

  it("filters cards by words in name, printed name or rules text, by color, type, rarity and mana value", () => {
    const cards = [
      card({ printingId: "a", name: "Birds of Paradise", flavorName: "Paradise Chocobo", typeLine: "Creature — Bird", colorIdentity: ["G"], rarity: "rare" }),
      card({ printingId: "b", name: "Opt", oracleText: "Scry 1. Draw a card.", colorIdentity: ["U"] }),
      card({ printingId: "c", name: "Sol Ring", typeLine: "Artifact", cmc: 9 }),
    ];
    const ids = (over: Partial<ReturnType<typeof emptySetFilters>>) => filterSetCards(cards, { ...emptySetFilters(), ...over }).map((c) => c.printingId);
    expect(ids({})).toEqual(["a", "b", "c"]);
    expect(ids({ text: "chocobo" })).toEqual(["a"]);
    expect(ids({ text: "draw card" })).toEqual(["b"]);
    expect(ids({ colors: ["C"] })).toEqual(["c"]);
    expect(ids({ colors: ["G"] })).toEqual(["a"]);
    expect(ids({ types: ["Artifact"] })).toEqual(["c"]);
    expect(ids({ rarities: ["rare"] })).toEqual(["a"]);
    expect(ids({ manaValues: [7] })).toEqual(["c"]);
  });

  it("sorts by number as a number, and by rarity from the rarest down", () => {
    const cards = [card({ printingId: "ten", collectorNumber: "10", rarity: "mythic" }), card({ printingId: "two", collectorNumber: "2" })];
    expect(sortSetCards(cards, "number").map((c) => c.printingId)).toEqual(["two", "ten"]);
    expect(sortSetCards(cards, "rarity").map((c) => c.printingId)).toEqual(["ten", "two"]);
  });
});
