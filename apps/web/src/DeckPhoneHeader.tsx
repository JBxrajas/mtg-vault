import { colorIdentityName, deckTargetSize, type DeckCardEntry, type DeckDetail } from "@mtg-vault/shared";
import { Link } from "@tanstack/react-router";
import { formatLabel } from "./DecksPage";
import { useI18n } from "./i18n";

const COLOR_ORDER = ["W", "U", "B", "R", "G"] as const;

/** The top of a deck on a phone: back, name, commander, how full it is, and one button for everything else. */
export function DeckPhoneHeader(props: { deck: DeckDetail["deck"]; cards: DeckCardEntry[]; count: number; issues: number; onMenu: () => void }) {
  const { deck, count } = props;
  const { t } = useI18n();
  const target = deckTargetSize(deck.format);
  const commanders = props.cards.filter((c) => c.board === "commander");
  const identity = COLOR_ORDER.filter((color) => commanders.some((c) => c.colorIdentity.includes(color)));
  const state = target && count > target ? "over" : target && count === target ? "done" : "";
  return (
    <header className="deck-compact">
      <div className="deck-compact-top">
        <Link to="/decks" className="deck-compact-back" aria-label={t("deck.backLong")}>
          ‹
        </Link>
        <div className="deck-compact-title">
          <h1>{deck.name}</h1>
          <small>
            {commanders.length > 0 ? `${commanders.map((c) => c.name).join(" · ")} · ${colorIdentityName(identity)}` : formatLabel(deck.format)}
          </small>
        </div>
        <button type="button" className="deck-compact-menu" aria-label={t("deck.menu")} onClick={props.onMenu}>
          ⋯
        </button>
      </div>
      <div className="deck-compact-size">
        {target && (
          <div className={`deck-progress ${state}`} role="progressbar" aria-label={t("decks.progress")} aria-valuemin={0} aria-valuemax={target} aria-valuenow={count}>
            <i style={{ width: `${Math.min(1, count / target) * 100}%` }} />
          </div>
        )}
        <span className={target && count > target ? "count over" : "count"}>{t("decks.cardCount", { count, target: target ? ` / ${target}` : "" })}</span>
        {props.issues > 0 && <span className="badge warn">⚠ {t("deck.problemsIn", { count: props.issues })}</span>}
      </div>
    </header>
  );
}
