import {
  cardCategory,
  CARD_CATEGORIES,
  emptySetFilters,
  filterSetCards,
  MANA_VALUE_CAP,
  RARITIES,
  sortSetCards,
  type ColorFilter,
  type SetCardFilters,
  type SetCardSort,
} from "@mtg-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { fetchSetCards, fetchSets } from "./api";
import { useI18n } from "./i18n";
import { SetViewer, type SetView } from "./SetViewer";

const COLORS = ["W", "U", "B", "R", "G", "C"] as const;
const SORTS = ["number", "name", "rarity", "mv"] as const;
const VIEW_KEY = "mtg-vault.setView";
/** Pictures drawn at a time; the rest wait behind "Show more", so a set of thousands stays quick. */
export const PAGE_SIZE = 60;

const savedView = (): SetView => {
  try {
    return localStorage.getItem(VIEW_KEY) === "cards" ? "cards" : "art";
  } catch {
    return "art";
  }
};

const toggle = <T,>(list: T[], item: T) => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);

/** A set as a gallery of its art (or of its cards), with search and filters. Everything is filtered in the browser. */
export function SetPage() {
  const { t } = useI18n();
  const { code } = useParams({ strict: false }) as { code: string };
  const sets = useQuery({ queryKey: ["cards", "sets"], queryFn: ({ signal }) => fetchSets(signal), staleTime: 3_600_000 });
  const { data, isLoading, error } = useQuery({ queryKey: ["cards", "set", code], queryFn: ({ signal }) => fetchSetCards(code, signal), staleTime: 3_600_000 });
  const [filters, setFilters] = useState<SetCardFilters>(emptySetFilters);
  const [sort, setSort] = useState<SetCardSort>("number");
  const [view, setView] = useState<SetView>(savedView);
  const [open, setOpen] = useState(false);
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [index, setIndex] = useState<number | null>(null);

  const set = sets.data?.find((s) => s.code === code);
  const all = data ?? [];
  const shown = sortSetCards(filterSetCards(all, filters), sort);
  const types = CARD_CATEGORIES.filter((c) => all.some((card) => cardCategory(card.typeLine) === c));
  const rarities = RARITIES.filter((r) => all.some((card) => card.rarity === r));
  const picked = filters.colors.length + filters.types.length + filters.rarities.length + filters.manaValues.length;

  const change = (next: Partial<SetCardFilters>) => {
    setFilters({ ...filters, ...next });
    setLimit(PAGE_SIZE);
  };
  const choose = (next: SetView) => {
    setView(next);
    try {
      localStorage.setItem(VIEW_KEY, next);
    } catch {
      // Storage can be blocked: the choice then lasts while the page is open.
    }
  };
  /** Colorless excludes the colors and the other way round. */
  const color = (c: ColorFilter) =>
    change({ colors: c === "C" ? (filters.colors.includes("C") ? [] : ["C"]) : toggle(filters.colors.filter((x) => x !== "C"), c) });
  const chip = (key: string, on: boolean, onClick: () => void, label: ReactNode) => (
    <button key={key} type="button" className={on ? "chip on" : "chip"} aria-pressed={on} onClick={onClick}>
      {label}
    </button>
  );

  return (
    <main className="page wide">
      <p>
        <Link to="/sets">‹ {t("set.back")}</Link>
      </p>
      <header className="set-header">
        {set?.iconSvgUri && <img className="set-icon" src={set.iconSvgUri} alt="" />}
        <div>
          <h1>{set?.name ?? code.toUpperCase()}</h1>
          {set && <span className="sub">{[code.toUpperCase(), set.releasedAt?.slice(0, 4), t("sets.cards", { count: set.count })].filter(Boolean).join(" · ")}</span>}
        </div>
      </header>

      <div className="set-toolbar">
        <input type="search" value={filters.text} onChange={(e) => change({ text: e.target.value })} placeholder={t("set.search")} aria-label={t("set.search.aria")} />
        <select value={sort} onChange={(e) => setSort(e.target.value as SetCardSort)} aria-label={t("set.sort")}>
          {SORTS.map((s) => (
            <option key={s} value={s}>
              {t(`set.sort.${s}`)}
            </option>
          ))}
        </select>
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
          {t("set.filters")}
          {picked > 0 && <span className="badge">{picked}</span>}
        </button>
        <div className="segmented" role="group" aria-label={t("set.view")}>
          {(["art", "cards"] as const).map((v) => (
            <button key={v} type="button" className={view === v ? "on" : undefined} aria-pressed={view === v} onClick={() => choose(v)}>
              {t(`set.view.${v}`)}
            </button>
          ))}
        </div>
      </div>

      {open && (
        <div className="set-filters">
          <div role="group" aria-label={t("set.filter.colors")} className="chips">
            {COLORS.map((c) => chip(c, filters.colors.includes(c), () => color(c), <><span className={`pip pip-${c.toLowerCase()}`} aria-hidden="true">{c}</span> {t(`color.${c}`)}</>))}
          </div>
          <div role="group" aria-label={t("set.filter.types")} className="chips">
            {types.map((c) => chip(c, filters.types.includes(c), () => change({ types: toggle(filters.types, c) }), t(`category.${c}`)))}
          </div>
          <div role="group" aria-label={t("set.filter.rarity")} className="chips">
            {rarities.map((r) => chip(r, filters.rarities.includes(r), () => change({ rarities: toggle(filters.rarities, r) }), t(`set.rarity.${r}`)))}
          </div>
          <div role="group" aria-label={t("set.filter.mv")} className="chips">
            <span className="filter-title">{t("set.filter.mv")}</span>
            {Array.from({ length: MANA_VALUE_CAP + 1 }, (_, n) =>
              chip(String(n), filters.manaValues.includes(n), () => change({ manaValues: toggle(filters.manaValues, n) }), n === MANA_VALUE_CAP ? `${n}+` : n),
            )}
          </div>
        </div>
      )}

      {isLoading && <p className="hint">{t("sets.loading")}</p>}
      {error && <p className="error">{error.message}</p>}
      {data && (
        <p className="hint set-count" role="status">
          {shown.length === 0 ? t("set.none") : t("set.shown", { shown: shown.length, total: all.length })}
          {(picked > 0 || filters.text) && (
            <button type="button" className="link" onClick={() => change(emptySetFilters())}>
              {t("set.clear")}
            </button>
          )}
        </p>
      )}

      <ul className={`set-gallery ${view}`}>
        {shown.slice(0, limit).map((c, i) => {
          const name = c.flavorName ?? c.name;
          return (
            <li key={c.printingId}>
              <button type="button" aria-label={t("set.open", { name })} onClick={() => setIndex(i)}>
                {c.image ? <img src={view === "art" ? c.image.artCrop : c.image.small} alt="" loading="lazy" /> : <span className="set-noimage">{t("set.noImage")}</span>}
              </button>
              <span className="set-caption">
                <span>{name}</span>
                <span className="sub">#{c.collectorNumber}</span>
              </span>
            </li>
          );
        })}
      </ul>
      {shown.length > limit && (
        <button type="button" className="set-more" onClick={() => setLimit(limit + PAGE_SIZE)}>
          {t("set.more")}
        </button>
      )}

      {index !== null && shown[index] && <SetViewer cards={shown} index={index} view={view} onIndex={setIndex} onClose={() => setIndex(null)} />}
      <footer className="credit">
        {t("credit.before")}
        <a href="https://scryfall.com">Scryfall</a>
        {t("credit.after")}
      </footer>
    </main>
  );
}
