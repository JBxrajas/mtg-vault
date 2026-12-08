import { colorWords, type CardProblem, type Color, type DeckCardEntry } from "@mtg-vault/shared";
import { useState } from "react";
import { CardPreview, previewPosition } from "./CardPreview";
import { useI18n } from "./i18n";
import { ManaCost } from "./ManaCost";

/**
 * How the cards are laid out. A phone offers `list` and `gallery`; a computer also `columns` and `stacks`, and calls
 * `list` "Panel" because the analysis sits beside it there.
 */
export const DECK_VIEWS = ["list", "columns", "stacks", "gallery"] as const;
export type DeckView = (typeof DECK_VIEWS)[number];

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
  /** The card the pointer or the keyboard is on, for the big picture beside the columns. */
  onPreview?: (card: DeckCardEntry) => void;
  hidden?: boolean;
}

/**
 * The cards of a board or of one type group, laid out as the view says. In every view a tap on a card opens its sheet,
 * where the copies, the art and the board are changed.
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
  if (props.view === "columns") return <NameList {...props} />;
  if (props.view === "stacks") return <Stack {...props} />;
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
              {!props.phone && <span className="line-count">{c.quantity}</span>}
              <span className="line-name">{c.name}</span>
              <span className="line-meta">
                {!owned.enough && <span className="owned no">{owned.text}</span>}
                <ManaCost cost={c.manaCost} />
              </span>
              {props.phone && <span className="line-qty">×{c.quantity}</span>}
            </button>
            <ProblemNotes problems={problems} />
          </li>
        );
      })}
    </ul>
  );
}

/** Just the names, so a whole deck fits on a computer screen; the picture of the one pointed at shows beside them. */
function NameList(props: DeckCardsProps) {
  const { t } = useI18n();
  return (
    <ul className="deck-names" hidden={props.hidden}>
      {props.cards.map((c) => {
        const owned = ownedBadge(c, t);
        const problems = props.problems.get(props.problemKey(c));
        return (
          <li key={`${c.oracleId}-${c.board}`} className={problems?.length ? "has-problem" : undefined}>
            <button
              type="button"
              aria-label={t("deck.open", { name: c.name, count: c.quantity })}
              title={owned.enough ? undefined : owned.text}
              onClick={() => props.onOpen(c)}
              onMouseEnter={() => props.onPreview?.(c)}
              onFocus={() => props.onPreview?.(c)}
            >
              <span className="line-count">{c.quantity}</span>
              <span className="line-name">{c.name}</span>
              {!owned.enough && <span className="missing-dot" aria-hidden="true" />}
              <ManaCost cost={c.manaCost} />
            </button>
            <ProblemNotes problems={problems} />
          </li>
        );
      })}
    </ul>
  );
}

/** Pictures overlapped so only each title bar shows, except the last; pointing at one shows it whole. */
function Stack(props: DeckCardsProps) {
  const { t } = useI18n();
  const [floating, setFloating] = useState<{ src: string; left: number; top: number } | null>(null);
  const notes = props.cards.flatMap((c) => props.problems.get(props.problemKey(c)) ?? []);
  return (
    <div hidden={props.hidden}>
      <ul className="deck-stack" onMouseLeave={() => setFloating(null)}>
        {props.cards.map((c) => {
          const owned = ownedBadge(c, t);
          const problem = props.problems.has(props.problemKey(c));
          return (
            <li key={`${c.oracleId}-${c.board}`} className={problem ? "has-problem" : undefined}>
              <button
                type="button"
                aria-label={t("deck.open", { name: c.name, count: c.quantity })}
                title={owned.enough ? undefined : owned.text}
                onClick={() => {
                  setFloating(null);
                  props.onOpen(c);
                }}
                onMouseEnter={(e) => {
                  if (c.image) setFloating({ src: c.image.normal, ...previewPosition(e.currentTarget.getBoundingClientRect(), { width: window.innerWidth, height: window.innerHeight }) });
                }}
              >
                {c.image ? <img src={c.image.small} alt="" loading="lazy" /> : <span className="tile-name">{c.name}</span>}
                {c.quantity > 1 && (
                  <span className="tile-qty" aria-hidden="true">
                    ×{c.quantity}
                  </span>
                )}
                {!owned.enough && <span className="missing-dot" aria-hidden="true" />}
              </button>
            </li>
          );
        })}
      </ul>
      <ProblemNotes problems={[...new Map(notes.map((n) => [n.code, n])).values()]} />
      {floating && <img className="floating-preview" style={{ left: floating.left, top: floating.top }} src={floating.src} alt="" aria-hidden="true" />}
    </div>
  );
}
