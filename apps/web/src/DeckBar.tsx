import { colorIdentityName, deckTargetSize, type DeckCardEntry, type DeckDetail } from "@mtg-vault/shared";
import { Link } from "@tanstack/react-router";
import type { CSSProperties, ReactNode } from "react";
import { formatLabel } from "./DecksPage";
import { useI18n } from "./i18n";
import { ManaCost } from "./ManaCost";

const COLOR_ORDER = ["W", "U", "B", "R", "G"] as const;

/**
 * The top of a deck on a computer, low and always in view: back, name, commander, how full the deck is, and the
 * controls passed as children (the view switch and the buttons). `issues` is the number of cards with a rule warning.
 */
export function DeckBar(props: { deck: DeckDetail["deck"]; cards: DeckCardEntry[]; count: number; issues: number; children: ReactNode }) {
  const { deck, count, issues } = props;
  const { t } = useI18n();
  const target = deckTargetSize(deck.format);
  const commanders = deck.format === "commander" ? props.cards.filter((c) => c.board === "commander") : [];
  const identity = COLOR_ORDER.filter((color) => commanders.some((c) => c.colorIdentity.includes(color)));
  const art = commanders.find((c) => c.image)?.image?.artCrop;
  const state = target && count > target ? "over" : target && count === target ? "done" : "";
  return (
    <header className={art ? "deck-bar has-art" : "deck-bar"} style={art ? ({ "--hero-art": `url("${art}")` } as CSSProperties) : undefined}>
      <Link to="/decks" className="deck-bar-back" aria-label={t("deck.backLong")}>
        ‹
      </Link>
      <div className="deck-bar-title">
        <h1>{deck.name}</h1>
        {commanders.length > 0 ? (
          <section className="deck-bar-commander" aria-label={t("commanderBar.label")}>
            <span>{commanders.map((c) => c.name).join(" · ")}</span>
            <ManaCost cost={identity.map((color) => `{${color}}`).join("")} />
            <span>{colorIdentityName(identity)}</span>
          </section>
        ) : (
          <div className="deck-bar-commander">{formatLabel(deck.format)}</div>
        )}
      </div>
      <div className="deck-bar-size">
        <span className={target && count > target ? "count over" : "count"}>{t("decks.cardCount", { count, target: target ? ` / ${target}` : "" })}</span>
        {target && (
          <div className={`deck-progress ${state}`} role="progressbar" aria-label={t("decks.progress")} aria-valuemin={0} aria-valuemax={target} aria-valuenow={count}>
            <i style={{ width: `${Math.min(1, count / target) * 100}%` }} />
          </div>
        )}
      </div>
      {deck.isPublic && <span className="badge">{t("deck.public")}</span>}
      {issues > 0 && <span className="badge warn">⚠ {t("deck.problemsIn", { count: issues })}</span>}
      <div className="deck-bar-actions">{props.children}</div>
    </header>
  );
}
