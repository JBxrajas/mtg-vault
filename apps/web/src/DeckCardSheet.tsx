import type { CardProblem, DeckBoard, DeckCardEntry } from "@mtg-vault/shared";
import { useState } from "react";
import { CardPreview } from "./CardPreview";
import { DeckArtPicker } from "./DeckArtPicker";
import { ownedBadge, ProblemNotes } from "./DeckCardList";
import { DeckSheet } from "./DeckSheet";
import { useI18n } from "./i18n";
import { ManaCost } from "./ManaCost";

/** Everything that can be done with one card of a deck: copies, art, which board it is on, and taking it out. */
export function DeckCardSheet(props: {
  card: DeckCardEntry;
  busy: boolean;
  problems?: CardProblem[] | undefined;
  /** The boards this card can be moved to (none for a commander). */
  moveTo: { board: DeckBoard; label: string }[];
  onClose: () => void;
  onSet: (quantity: number) => void;
  onPrinting: (printingId: string) => void;
  onMove: (board: DeckBoard) => void;
}) {
  const { card } = props;
  const { t } = useI18n();
  const [choosingArt, setChoosingArt] = useState(false);
  const owned = ownedBadge(card, t);
  return (
    <DeckSheet label={card.name} onClose={props.onClose}>
      <div className="sheet-card">
        <CardPreview name={card.name} image={card.image} className="thumb-wrap sheet-thumb" />
        <div className="deck-row-info">
          <ManaCost cost={card.manaCost} />
          <span className="sub">{card.typeLine}</span>
          <span className={owned.enough ? "owned yes" : "owned no"}>{owned.text}</span>
          <ProblemNotes problems={props.problems} />
        </div>
      </div>
      <div className="sheet-qty">
        <button type="button" aria-label={t("deck.less", { name: card.name })} disabled={props.busy} onClick={() => props.onSet(card.quantity - 1)}>
          −
        </button>
        <output aria-label={t("deck.quantity", { name: card.name })}>{card.quantity}</output>
        <button type="button" aria-label={t("deck.more", { name: card.name })} disabled={props.busy} onClick={() => props.onSet(card.quantity + 1)}>
          +
        </button>
      </div>
      <button type="button" aria-expanded={choosingArt} aria-label={t("deck.art", { name: card.name })} onClick={() => setChoosingArt(!choosingArt)}>
        {t("deck.changeArt")}
      </button>
      {choosingArt && <DeckArtPicker oracleId={card.oracleId} current={card.printingId} busy={props.busy} onPick={props.onPrinting} />}
      {props.moveTo.map((m) => (
        <button key={m.board} type="button" disabled={props.busy} onClick={() => props.onMove(m.board)}>
          {t("deck.moveTo", { board: m.label })}
        </button>
      ))}
      <button type="button" className="btn-primary" onClick={props.onClose}>
        {t("deck.done")}
      </button>
      <button type="button" className="sheet-remove" disabled={props.busy} aria-label={t("deck.remove", { name: card.name })} onClick={() => props.onSet(0)}>
        {t("deck.removeFromDeck")}
      </button>
    </DeckSheet>
  );
}
