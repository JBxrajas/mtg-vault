import { z } from "zod";
import { MANA_VALUE_CAP, normalizeText, type ColorFilter } from "./collection-filter.js";
import { cardCategory, type CardCategory } from "./decks.js";
import type { CardImage, Color } from "./index.js";

/** A set that has cards in the catalog. */
export interface SetSummary {
  code: string;
  name: string;
  /** Scryfall's set type: expansion, commander, masters, token… */
  setType: string;
  releasedAt: string | null;
  /** Printings of the set held in the catalog. */
  count: number;
  /** The set symbol, a black SVG. */
  iconSvgUri: string | null;
}

/** One printing as the set explorer shows and filters it. */
export interface SetCard {
  printingId: string;
  oracleId: string;
  name: string;
  /** The name printed instead of the card's own, when there is one. */
  flavorName: string | null;
  collectorNumber: string;
  lang: string;
  rarity: string;
  typeLine: string;
  manaCost: string | null;
  cmc: number;
  oracleText: string | null;
  colorIdentity: Color[];
  image: CardImage | null;
}

export const setCodeParamSchema = z.object({ code: z.string().regex(/^[a-z0-9]{2,10}$/) });

/** The kinds of set the explorer offers; `main` is everything but promos, tokens and the like. */
export const SET_KINDS = ["main", "expansion", "commander", "masters", "special", "extra", "all"] as const;
export type SetKind = (typeof SET_KINDS)[number];

const EXTRA_TYPES = ["promo", "token", "memorabilia", "minigame", "alchemy"];
const KIND_TYPES = {
  expansion: ["expansion", "core"],
  commander: ["commander"],
  masters: ["masters", "masterpiece", "draft_innovation"],
} as const;

export function inSetKind(setType: string, kind: SetKind): boolean {
  if (kind === "all") return true;
  if (kind === "main") return !EXTRA_TYPES.includes(setType);
  if (kind === "extra") return EXTRA_TYPES.includes(setType);
  if (kind === "special") return !EXTRA_TYPES.includes(setType) && !Object.values(KIND_TYPES).some((types) => (types as readonly string[]).includes(setType));
  return (KIND_TYPES[kind] as readonly string[]).includes(setType);
}

/** The sets of a kind whose name or code has every word of `text`. */
export function filterSets(sets: SetSummary[], text: string, kind: SetKind): SetSummary[] {
  const words = normalizeText(text).split(" ").filter(Boolean);
  return sets.filter((s) => {
    if (!inSetKind(s.setType, kind)) return false;
    const haystack = normalizeText(`${s.name} ${s.code} ${s.releasedAt?.slice(0, 4) ?? ""}`);
    return words.every((w) => haystack.includes(w));
  });
}

export interface SetCardFilters {
  /** Words that must all appear in the name (or printed name), type, rules text or collector number. */
  text: string;
  /** Cards that have all of these colors (more are fine); `C` alone means colorless. Empty means any. */
  colors: ColorFilter[];
  types: CardCategory[];
  rarities: string[];
  /** Mana values to show; `MANA_VALUE_CAP` stands for that value or more. Empty means any. */
  manaValues: number[];
}

export const emptySetFilters = (): SetCardFilters => ({ text: "", colors: [], types: [], rarities: [], manaValues: [] });

export function filterSetCards(cards: SetCard[], f: SetCardFilters): SetCard[] {
  const words = normalizeText(f.text).split(" ").filter(Boolean);
  return cards.filter((c) => {
    if (words.length > 0) {
      const haystack = normalizeText([c.name, c.flavorName ?? "", c.typeLine, c.oracleText ?? "", c.collectorNumber].join(" "));
      if (!words.every((w) => haystack.includes(w))) return false;
    }
    if (f.colors.length > 0) {
      const ok = f.colors.includes("C") ? c.colorIdentity.length === 0 : f.colors.every((color) => c.colorIdentity.includes(color as Color));
      if (!ok) return false;
    }
    if (f.types.length > 0 && !f.types.includes(cardCategory(c.typeLine))) return false;
    if (f.rarities.length > 0 && !f.rarities.includes(c.rarity)) return false;
    if (f.manaValues.length > 0 && !f.manaValues.includes(Math.min(MANA_VALUE_CAP, Math.floor(c.cmc)))) return false;
    return true;
  });
}

export const RARITIES = ["common", "uncommon", "rare", "mythic", "special", "bonus"] as const;
export type SetCardSort = "number" | "name" | "rarity" | "mv";

/** A sorted copy; ties fall back to the collector number ("2" before "10"). Rarity goes from the rarest down. */
export function sortSetCards(cards: SetCard[], sort: SetCardSort): SetCard[] {
  const byNumber = (a: SetCard, b: SetCard) => a.collectorNumber.localeCompare(b.collectorNumber, "en", { numeric: true });
  const rank = (c: SetCard) => RARITIES.indexOf(c.rarity as (typeof RARITIES)[number]);
  return [...cards].sort((a, b) => {
    const order = sort === "name" ? a.name.localeCompare(b.name) : sort === "rarity" ? rank(b) - rank(a) : sort === "mv" ? a.cmc - b.cmc : 0;
    return order || byNumber(a, b);
  });
}
