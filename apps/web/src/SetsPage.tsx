import { filterSets, SET_KINDS, type SetKind } from "@mtg-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { fetchSets } from "./api";
import { useI18n } from "./i18n";

/** Every set of the catalog, newest first, to pick one and walk through its art. */
export function SetsPage() {
  const { t } = useI18n();
  const [text, setText] = useState("");
  const [kind, setKind] = useState<SetKind>("main");
  const { data, isLoading, error } = useQuery({ queryKey: ["cards", "sets"], queryFn: ({ signal }) => fetchSets(signal), staleTime: 3_600_000 });
  // A search looks through every kind: someone typing a name means that set, whatever it is.
  const shown = filterSets(data ?? [], text, text.trim() ? "all" : kind);
  return (
    <main className="page wide">
      <h1>{t("sets.title")}</h1>
      <p className="subtitle">{t("sets.subtitle")}</p>
      <input className="search" type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder={t("sets.search")} aria-label={t("sets.search.aria")} />
      <div className="chips set-kinds" role="group" aria-label={t("sets.kinds")}>
        {SET_KINDS.map((k) => (
          <button key={k} type="button" className={kind === k && !text.trim() ? "chip on" : "chip"} aria-pressed={kind === k && !text.trim()} onClick={() => { setKind(k); setText(""); }}>
            {t(`sets.kind.${k}`)}
          </button>
        ))}
      </div>
      {isLoading && <p className="hint">{t("sets.loading")}</p>}
      {error && <p className="error">{t("sets.error", { message: error.message })}</p>}
      {data && (
        <p className="hint" role="status">
          {shown.length === 0 ? t("sets.none") : t("sets.shown", { count: shown.length })}
        </p>
      )}
      <ul className="set-list">
        {shown.map((s) => (
          <li key={s.code}>
            <Link to="/sets/$code" params={{ code: s.code }} className="set-card">
              {s.iconSvgUri && <img className="set-icon" src={s.iconSvgUri} alt="" loading="lazy" />}
              <span className="set-name">{s.name}</span>
              <span className="sub">
                {[s.code.toUpperCase(), s.releasedAt?.slice(0, 4), t("sets.cards", { count: s.count })].filter(Boolean).join(" · ")}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <footer className="credit">
        {t("credit.before")}
        <a href="https://scryfall.com">Scryfall</a>
        {t("credit.after")}
      </footer>
    </main>
  );
}
