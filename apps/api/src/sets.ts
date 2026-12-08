import type { Color, SetCard, SetSummary } from "@mtg-vault/shared";
import { sql } from "drizzle-orm";
import { toCardImage } from "./cards.js";
import { getDb } from "./db.js";

const date = (v: unknown) => (v == null ? null : String(v).slice(0, 10));

/** Every set with at least one printing in the catalog, newest first. */
export async function listSets(): Promise<SetSummary[]> {
  const rows = await getDb().execute<Record<string, unknown>>(sql`
    select s.code, s.name, s.set_type, s.released_at, s.icon_svg_uri, n.count
    from sets s
    join (select set_id, count(*)::int as count from printings group by set_id) n on n.set_id = s.id
    order by s.released_at desc nulls last, s.name
  `);
  return rows.map((r) => ({
    code: r.code as string,
    name: r.name as string,
    setType: r.set_type as string,
    releasedAt: date(r.released_at),
    count: Number(r.count),
    iconSvgUri: (r.icon_svg_uri as string | null) ?? null,
  }));
}

/** A database row as the explorer's card; exported for tests. */
export function toSetCard(r: Record<string, unknown>): SetCard {
  return {
    printingId: r.id as string,
    oracleId: r.oracle_id as string,
    name: r.name as string,
    flavorName: (r.flavor_name as string | null) ?? null,
    collectorNumber: r.collector_number as string,
    lang: r.lang as string,
    rarity: r.rarity as string,
    typeLine: r.type_line as string,
    manaCost: (r.mana_cost as string | null) ?? null,
    cmc: Number(r.cmc ?? 0),
    oracleText: (r.oracle_text as string | null) ?? null,
    colorIdentity: ((r.color_identity as string[] | null) ?? []) as Color[],
    image: toCardImage(r.image_uris),
  };
}

/** All printings of one set. The client filters them, so there is no paging: the largest set is a few thousand rows. */
export async function listSetCards(code: string): Promise<SetCard[]> {
  const rows = await getDb().execute<Record<string, unknown>>(sql`
    select p.id, p.oracle_id, p.collector_number, p.lang, p.rarity, p.flavor_name, p.image_uris,
           c.name, c.type_line, c.mana_cost, c.cmc, c.oracle_text, c.color_identity
    from sets s
    join printings p on p.set_id = s.id
    join cards c on c.oracle_id = p.oracle_id
    where s.code = ${code}
  `);
  return rows.map(toSetCard);
}
