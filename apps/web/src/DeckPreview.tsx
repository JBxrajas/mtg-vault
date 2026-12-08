import type { DeckCardEntry } from "@mtg-vault/shared";
import { useState } from "react";
import { FlipButton } from "./CardPreview";
import { ownedBadge } from "./DeckCardList";
import { useI18n } from "./i18n";
import { ManaCost } from "./ManaCost";

/** The big picture of the card pointed at, beside the columns of names. */
export function DeckPreview({ card, onOpen }: { card: DeckCardEntry; onOpen: (card: DeckCardEntry) => void }) {
  const { t } = useI18n();
  const [back, setBack] = useState(false);
  const owned = ownedBadge(card, t);
  return (
    <aside className="deck-preview">
      {card.image ? (
        <img src={back && card.image.back ? card.image.back.normal : card.image.normal} alt={card.name} />
      ) : (
        <div className="deck-preview-empty">{card.name}</div>
      )}
      {card.image?.back && <FlipButton name={card.name} back={back} onClick={() => setBack(!back)} />}
      <ManaCost cost={card.manaCost} />
      <span className="sub">{card.typeLine}</span>
      <span className={owned.enough ? "owned yes" : "owned no"}>{owned.text}</span>
      <button type="button" onClick={() => onOpen(card)}>
        {t("deck.cardOptions")}
      </button>
    </aside>
  );
}
