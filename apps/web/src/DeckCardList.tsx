import { colorWords, type CardProblem, type Color, type DeckCardEntry } from "@mtg-vault/shared";
import { CardPreview } from "./CardPreview";
import { useI18n } from "./i18n";
import { ManaCost } from "./ManaCost";

export type DeckView = "list" | "gallery";

/** "Owned" badge: whether the collection covers the copies the deck needs. */
export function ownedBadge(card: Pick<DeckCardEntry, "owned" | "quantity">, t: ReturnType<typeof useI18n>["t"]) {
  if (card.owned >= card.quantity) return { text: t("deck.owned"), enough: true };
  return { text: t("deck.own", { owned: card.owned, needed: card.quantity }), enough: false };
}

/** Problem parameters for the text: color letters become words ("R" → "Red"). */
const readable = (p: CardProblem) =>
  typeof p.params.colors === "string" ? { ...p.params, colors: colorWords(p.params.colors.split(" ") as Color[]).join(", ") } : p.params;

export function ProblemNotes({ problems }: { problems?: CardProblem[] | undefined }) {
  const { t } = useI18n();
  return (
    <>
      {problems?.map((p) => (
        <span key={p.code} className="problem" role="note">
          ⚠ {t(`problem.${p.code}`, readable(p))}
        </span>
      ))}
    </>
  );
}

export interface DeckCardsProps {
  cards: DeckCardEntry[];
  view: DeckView;
  phone: boolean;
  busy: boolean;
  problems: Map<string, CardProblem[]>;
  problemKey: (card: DeckCardEntry) => string;
  onOpen: (card: DeckCardEntry) => void;
  onSet: (card: DeckCardEntry, quantity: number) => void;
  hidden?: boolean;
}

/**
 * The cards of a board or of one type group, as one line each or as a grid of pictures. Either way a tap on a card
 * opens its sheet. On a computer the list also has the copies stepper and the bigger picture on hover.
 */
export function DeckCards(props: DeckCardsProps) {
  const { t } = useI18n();
  if (props.view === "gallery") {
    return (
      <ul className="deck-gallery" hidden={props.hidden}>
        {props.cards.map((c) => {
          const owned = ownedBadge(c, t);
          const problems = props.problems.get(props.problemKey(c));
          return (
            <li key={`${c.oracleId}-${c.board}`} className={problems?.length ? "deck-tile has-problem" : "deck-tile"}>
              <button type="button" aria-label={t("deck.open", { name: c.name, count: c.quantity })} onClick={() => props.onOpen(c)}>
                {c.image ? <img src={c.image.small} alt="" loading="lazy" /> : <span className="tile-name">{c.name}</span>}
                <span className="tile-qty" aria-hidden="true">
                  ×{c.quantity}
                </span>
              </button>
              {!owned.enough && <span className="owned no">{owned.text}</span>}
              <ProblemNotes problems={problems} />
            </li>
          );
        })}
      </ul>
    );
  }
  return (
    <ul className="deck-rows compact" hidden={props.hidden}>
      {props.cards.map((c) => {
        const owned = ownedBadge(c, t);
        const problems = props.problems.get(props.problemKey(c));
        return (
          <li key={`${c.oracleId}-${c.board}`} className={problems?.length ? "deck-line has-problem" : "deck-line"}>
            {!props.phone && <CardPreview name={c.name} image={c.image} />}
            <button type="button" className={props.phone ? "line-open stacked" : "line-open"} aria-label={t("deck.open", { name: c.name, count: c.quantity })} onClick={() => props.onOpen(c)}>
              {props.phone && (c.image ? <img src={c.image.small} alt="" loading="lazy" /> : <span className="thumb-ph" aria-hidden="true" />)}
              <span className="line-name">{c.name}</span>
              <span className="line-meta">
                {!owned.enough && <span className="owned no">{owned.text}</span>}
                <ManaCost cost={c.manaCost} />
              </span>
              {props.phone && <span className="line-qty">×{c.quantity}</span>}
            </button>
            {!props.phone && (
              <div className="qty">
                <button type="button" aria-label={t("deck.less", { name: c.name })} disabled={props.busy} onClick={() => props.onSet(c, c.quantity - 1)}>
                  −
                </button>
                <output aria-label={t("deck.quantity", { name: c.name })}>{c.quantity}</output>
                <button type="button" aria-label={t("deck.more", { name: c.name })} disabled={props.busy} onClick={() => props.onSet(c, c.quantity + 1)}>
                  +
                </button>
              </div>
            )}
            <ProblemNotes problems={problems} />
          </li>
        );
      })}
    </ul>
  );
}
