import { describe, expect, it } from "vitest";
import { toSetCard } from "./sets.js";

describe("toSetCard", () => {
  it("turns numbers stored as text into numbers and missing values into null", () => {
    const row = { id: "p", oracle_id: "o", name: "Opt", collector_number: "59", lang: "en", rarity: "common", type_line: "Instant", cmc: "1.0", color_identity: null, image_uris: null };
    expect(toSetCard(row)).toMatchObject({ printingId: "p", cmc: 1, colorIdentity: [], flavorName: null, manaCost: null, oracleText: null, image: null });
  });
});
