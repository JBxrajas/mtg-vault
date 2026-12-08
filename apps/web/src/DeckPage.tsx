import {
  cardProblems,
  deckBoards,
  deckCount,
  deckFormatSchema,
  deckTargetSize,
  groupByCategory,
  problemKey,
  type CardProblem,
  type DeckBoard,
  type DeckCardEntry,
  type DeckDetail,
  type DeckFormat,
} from "@mtg-vault/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { searchCards } from "./api";
import { fetchMe } from "./auth";
import { addDeckCard, deleteDeck, fetchDeck, setDeckCard, updateDeck } from "./decksApi";
import { CardPreview } from "./CardPreview";
import { CommanderBar } from "./CommanderBar";
import { DeckAnalysis } from "./DeckAnalysis";
import { DeckBar } from "./DeckBar";
import { DeckPreview } from "./DeckPreview";
import { DeckTypeSplit } from "./DeckTypeSplit";
import { DeckListTools } from "./DeckListTools";
import { formatLabel } from "./DecksPage";
import { useI18n } from "./i18n";
import { DECK_VIEWS, DeckCards, ownedBadge, type DeckCardsProps, type DeckView } from "./DeckCardList";
import { DeckCardSheet } from "./DeckCardSheet";
import { DeckPhoneHeader } from "./DeckPhoneHeader";
import { DeckSheet } from "./DeckSheet";
import { usePhone } from "./usePhone";
import { ManaCost } from "./ManaCost";
import { Tip } from "./Tip";
import { useDebouncedValue } from "./useDebouncedValue";

const BOARD_KEY = {
  main: "board.main",
  commander: "board.commander",
  sideboard: "board.sideboard",
  maybeboard: "board.maybeboard",
} as const;

const VIEW_KEY = "mtg-vault.deckView";

/** The way the cards are shown, remembered on this device. */
function useDeckView() {
  const [view, setView] = useState<DeckView>(() => {
    try {
      const saved = localStorage.getItem(VIEW_KEY);
      return DECK_VIEWS.find((v) => v === saved) ?? "list";
    } catch {
      return "list";
    }
  });
  const choose = (next: DeckView) => {
    setView(next);
    try {
      localStorage.setItem(VIEW_KEY, next);
    } catch {
      // Storage can be blocked: the choice then lasts while the page is open.
    }
  };
  return [view, choose] as const;
}

/** How long the "Undo" offer stays after taking a card out. */
const UNDO_MS = 8000;

export { ownedBadge };

export function DeckPage() {
  const { t } = useI18n();
  const { deckId } = useParams({ strict: false }) as { deckId: string };
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { data: me, isLoading: loadingMe } = useQuery({ queryKey: ["me"], queryFn: ({ signal }) => fetchMe(signal) });
  const { data, isLoading, error } = useQuery({
    queryKey: ["deck", deckId],
    queryFn: () => fetchDeck(deckId),
    enabled: !!me,
  });
  const [tab, setTab] = useState<"main" | "sideboard" | "maybeboard">("main");
  const phone = usePhone();
  const [chosen, setView] = useDeckView();
  // A phone has no room for columns or stacks: it shows the list until the choice is one it has.
  const view: DeckView = phone && chosen !== "gallery" ? "list" : chosen;
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [menu, setMenu] = useState(false);
  const [analysis, setAnalysis] = useState(false);
  const [previewKey, setPreviewKey] = useState<string | null>(null);
  const [removed, setRemoved] = useState<DeckCardEntry | null>(null);
  useEffect(() => {
    if (!removed) return;
    const timer = setTimeout(() => setRemoved(null), UNDO_MS);
    return () => clearTimeout(timer);
  }, [removed]);

  const store = (detail: DeckDetail) => {
    queryClient.setQueryData(["deck", deckId], detail);
    void queryClient.invalidateQueries({ queryKey: ["decks"] });
  };
  const setCard = useMutation({
    mutationFn: (v: { oracleId: string; board: DeckBoard; quantity?: number; printingId?: string | null }) => setDeckCard(deckId, v),
    onSuccess: store,
  });
  const addCard = useMutation({
    mutationFn: (v: { oracleId: string; board: DeckBoard }) => addDeckCard(deckId, { ...v, quantity: 1 }),
    onSuccess: store,
  });
  const chooseCommander = useMutation({
    mutationFn: (v: { oracleId: string; printingId: string | null }) =>
      addDeckCard(deckId, { oracleId: v.oracleId, board: "commander", quantity: 1, ...(v.printingId ? { printingId: v.printingId } : {}) }),
    onSuccess: store,
  });
  // Moving is adding to the other board and then taking out of this one: if the second step fails the card is in
  // both, never in neither.
  const move = useMutation({
    mutationFn: async (v: { card: DeckCardEntry; board: DeckBoard }) => {
      const { oracleId, quantity, printingId } = v.card;
      store(await addDeckCard(deckId, { oracleId, board: v.board, quantity, ...(printingId ? { printingId } : {}) }));
      return setDeckCard(deckId, { oracleId, board: v.card.board, quantity: 0 });
    },
    onSuccess: store,
  });
  const restore = useMutation({
    mutationFn: (v: { oracleId: string; board: DeckBoard; quantity: number; printingId?: string }) => addDeckCard(deckId, v),
    onSuccess: store,
  });
  const remove = useMutation({
    mutationFn: () => deleteDeck(deckId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["decks"] });
      await navigate({ to: "/decks" });
    },
  });

  if (!loadingMe && !me) {
    return (
      <main className="page">
        <p className="hint">
          <Link to="/login">{t("auth.signIn")}</Link>
          {t("deck.signInTo")}
        </p>
      </main>
    );
  }
  if (isLoading || !data) {
    return (
      <main className="page">
        {error ? <p className="error">{error.message}</p> : <p className="hint">{t("common.loading")}</p>}
        <p>
          <Link to="/decks">{t("deck.backLong")}</Link>
        </p>
      </main>
    );
  }

  const { deck, cards } = data;
  const target = deckTargetSize(deck.format);
  const count = deckCount(cards);
  const mutationError = setCard.error ?? addCard.error ?? chooseCommander.error ?? move.error;
  const busy = setCard.isPending || addCard.isPending || chooseCommander.isPending || move.isPending;
  const isCommander = deck.format === "commander";
  const needsCommander = isCommander && !cards.some((c) => c.board === "commander");
  const problems = isCommander ? cardProblems(cards) : new Map<string, CardProblem[]>();
  const flat = (board: DeckBoard) => cards.filter((c) => c.board === board);

  const keyOf = (c: DeckCardEntry) => `${c.oracleId}-${c.board}`;
  const opened = cards.find((c) => keyOf(c) === openKey);
  const setQuantity = (card: DeckCardEntry, quantity: number) => {
    setCard.mutate(
      { oracleId: card.oracleId, board: card.board, quantity },
      quantity <= 0 ? { onSuccess: () => setRemoved(card) } : undefined,
    );
    if (quantity <= 0) setOpenKey(null);
  };
  const undo = () => {
    if (!removed) return;
    const { oracleId, board, quantity, printingId } = removed;
    setRemoved(null);
    // A commander goes back through the same call as choosing one.
    if (board === "commander") chooseCommander.mutate({ oracleId, printingId });
    else restore.mutate({ oracleId, board, quantity, ...(printingId ? { printingId } : {}) });
  };

  const listProps = {
    view,
    phone,
    busy,
    problems,
    problemKey,
    onOpen: (c: DeckCardEntry) => setOpenKey(keyOf(c)),
    onSet: setQuantity,
    onPreview: (c: DeckCardEntry) => setPreviewKey(keyOf(c)),
  };
  const shownCards = tab === "main" ? cards.filter((c) => c.board === "main" || c.board === "commander") : flat(tab);
  const previewed = shownCards.find((c) => keyOf(c) === previewKey) ?? shownCards.find((c) => c.board === "commander") ?? shownCards[0];
  const beside = !phone && (view === "list" || view === "gallery");
  const art = isCommander ? cards.find((c) => c.board === "commander" && c.image)?.image?.artCrop : undefined;
  const viewSwitch = (views: readonly DeckView[]) => (
    <div className="segmented deck-view" role="group" aria-label={t("deck.view")}>
      {views.map((v) => (
        <button key={v} type="button" className={view === v ? "on" : undefined} aria-pressed={view === v} onClick={() => setView(v)}>
          {v === "list" && !phone ? t("deck.view.panel") : t(`deck.view.${v}`)}
        </button>
      ))}
    </div>
  );
  const commanderBar = isCommander && (
    <CommanderBar
      cards={cards}
      busy={busy}
      onChoose={(choice) => chooseCommander.mutate({ oracleId: choice.card.oracleId, printingId: choice.printingId })}
    />
  );
  const tools = (
    <div className="deck-tools">
      <DeckSettings deckId={deckId} deck={deck} onDelete={() => remove.mutate()} deleting={remove.isPending} />
      <DeckListTools deckId={deckId} deckName={deck.name} cards={cards} needsCommander={needsCommander} />
    </div>
  );

  return (
    <main className="page wide">
      {phone ? (
        <DeckPhoneHeader deck={deck} cards={cards} count={count} issues={problems.size} onMenu={() => setMenu(true)} />
      ) : (
        <DeckBar deck={deck} cards={cards} count={count} issues={problems.size}>
          {viewSwitch(DECK_VIEWS)}
          {isCommander && (
            <button type="button" className={beside ? "deck-bar-analysis beside" : "deck-bar-analysis"} onClick={() => setAnalysis(true)}>
              {t("deck.analysisButton")}
            </button>
          )}
          <button type="button" className="deck-bar-menu" aria-label={t("deck.tools")} onClick={() => setMenu(true)}>
            ⋯
          </button>
        </DeckBar>
      )}
      {mutationError && <p className="error">{mutationError.message}</p>}
      {restore.error && <p className="error">{restore.error.message}</p>}

      {commanderBar}

      <div className={beside ? "deck-layout with-panel" : !phone && view === "columns" && previewed ? "deck-layout with-preview" : "deck-layout"}>
      {beside && (
        <aside className="deck-side">
          {art && <img className="deck-side-art" src={art} alt="" />}
          <DeckTypeSplit cards={cards} />
          {isCommander && <DeckAnalysis cards={cards} />}
        </aside>
      )}
      {!phone && view === "columns" && previewed && <DeckPreview key={keyOf(previewed)} card={previewed} onOpen={listProps.onOpen} />}
      <div className="deck-main">
      <div className="deck-toolbar">
      <AddCards
        formats={deckBoards(deck.format)}
        busy={busy}
        onAdd={(oracleId, board) => addCard.mutate({ oracleId, board })}
      />

      {/* The help bubble sits beside the tabs, not inside them: the tabs scroll sideways on a phone, and a scrolling box clips (and scrolls) anything that hangs out of it. */}
      <div className="tabs-row">
        <div className="tabs" role="group" aria-label={t("deck.boards")}>
          {(["main", "sideboard", "maybeboard"] as const).map((b) => (
            <button key={b} type="button" aria-pressed={tab === b} className={tab === b ? "tab on" : "tab"} onClick={() => setTab(b)}>
              {t(BOARD_KEY[b])} ({b === "main" ? count : flat(b).reduce((n, c) => n + c.quantity, 0)})
            </button>
          ))}
        </div>
        <Tip label={t("deck.boards.tip.label")}>{t("deck.boards.tip.text")}</Tip>
      </div>
      </div>

      {phone && viewSwitch(["list", "gallery"])}

      {tab === "main" ? (
        <MainBoard {...listProps} cards={cards} />
      ) : (
        <>
          <DeckCards {...listProps} cards={flat(tab)} />
          {flat(tab).length === 0 && <p className="hint">{t("deck.nothing", { board: t(BOARD_KEY[tab]).toLowerCase() })}</p>}
        </>
      )}
      </div>
      </div>

      {menu && (
        <DeckSheet label={t(phone ? "deck.menu" : "deck.tools")} onClose={() => setMenu(false)}>
          {deck.description && <p className="subtitle">{deck.description}</p>}
          {tools}
          {phone && isCommander && <DeckAnalysis cards={cards} />}
        </DeckSheet>
      )}
      {analysis && (
        <DeckSheet label={t("deck.analysisButton")} onClose={() => setAnalysis(false)}>
          <DeckAnalysis cards={cards} />
        </DeckSheet>
      )}
      {opened && (
        <DeckCardSheet
          key={keyOf(opened)}
          card={opened}
          busy={busy}
          problems={problems.get(problemKey(opened))}
          moveTo={
            opened.board === "commander"
              ? []
              : (["main", "sideboard", "maybeboard"] as const).filter((b) => b !== opened.board).map((b) => ({ board: b, label: t(BOARD_KEY[b]).toLowerCase() }))
          }
          onClose={() => setOpenKey(null)}
          onSet={(quantity) => setQuantity(opened, quantity)}
          onPrinting={(printingId) => setCard.mutate({ oracleId: opened.oracleId, board: opened.board, printingId })}
          onMove={(board) => {
            setOpenKey(null);
            move.mutate({ card: opened, board });
          }}
        />
      )}
      {removed && (
        <div className="undo-bar" role="status">
          <span>{t("deck.removed", { name: removed.name })}</span>
          <button type="button" onClick={undo}>
            {t("deck.undo")}
          </button>
        </div>
      )}
    </main>
  );
}

function MainBoard(props: Omit<DeckCardsProps, "hidden">) {
  const { t } = useI18n();
  const groups = groupByCategory(props.cards);
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  if (groups.length === 0) return <p className="hint">{t("deck.empty")}</p>;
  const toggle = (category: string) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (!next.delete(category)) next.add(category);
      return next;
    });
  // Columns and stacks are for seeing everything at once: their groups do not fold.
  const folds = props.view === "list" || props.view === "gallery";
  const allCollapsed = groups.every((g) => collapsed.has(g.category));
  return (
    <div>
      {folds && groups.length > 1 && (
        <button type="button" className="link fold-all" onClick={() => setCollapsed(allCollapsed ? new Set() : new Set(groups.map((g) => g.category)))}>
          {allCollapsed ? t("deck.expandAll") : t("deck.collapseAll")}
        </button>
      )}
      <div className={`deck-groups view-${props.view}`}>
        {groups.map((g) => {
          const open = !folds || !collapsed.has(g.category);
          const bad = g.items.filter((c) => props.problems.has(problemKey(c))).length;
          const title = (
            <>
              {t(`category.${g.category}`)} <span className="count">({g.count})</span>
            </>
          );
          return (
            <section key={g.category} aria-label={t(`category.${g.category}`)}>
              <h2 className="group-title">
                {folds ? (
                  <button type="button" className={open ? "group-toggle open" : "group-toggle"} aria-expanded={open} onClick={() => toggle(g.category)}>
                    {title}
                  </button>
                ) : (
                  title
                )}
                {bad > 0 && !open && <span className="problem-count">{t("deck.problemsIn", { count: bad })}</span>}
              </h2>
              <DeckCards {...props} cards={g.items} hidden={!open} />
            </section>
          );
        })}
      </div>
    </div>
  );
}

function AddCards(props: { formats: DeckBoard[]; busy: boolean; onAdd: (oracleId: string, board: DeckBoard) => void }) {
  const { t } = useI18n();
  const [text, setText] = useState("");
  const [board, setBoard] = useState<DeckBoard>("main");
  const [added, setAdded] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const q = useDebouncedValue(text.trim(), 300);

  /** Adding a card closes the results and clears the box, ready for the next one; a line says what was added. */
  const add = (card: { oracleId: string; name: string }) => {
    props.onAdd(card.oracleId, board);
    setText("");
    setAdded(t("deck.added", { name: card.name, board: t(BOARD_KEY[board]).toLowerCase() }));
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setAdded(null), 4000);
    input.current?.focus();
  };
  const { data, isFetching } = useQuery({
    queryKey: ["cards", "search", "deck", q],
    queryFn: ({ signal }) => searchCards({ q, limit: 8 }, signal),
    enabled: q.length >= 2,
  });
  return (
    <section className="add-cards" aria-label={t("deck.addCards")}>
      <div className="add-cards-bar">
        <input
          ref={input}
          type="search"
          aria-label={t("deck.searchToAdd")}
          placeholder={t("deck.addPlaceholder")}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <select aria-label={t("deck.addToBoard")} value={board} onChange={(e) => setBoard(e.target.value as DeckBoard)}>
          {props.formats.map((b) => (
            <option key={b} value={b}>
              {t(BOARD_KEY[b])}
            </option>
          ))}
        </select>
      </div>
      <p className="hint added" role="status">
        {added}
      </p>
      {q.length >= 2 && isFetching && <p className="hint">{t("search.searching")}</p>}
      <ul className="deck-rows">
        {text.trim().length >= 2 &&
          q.length >= 2 &&
          data?.map((c) => (
            <li key={c.oracleId} className="deck-row">
              <CardPreview name={c.name} image={c.image} />
              <div className="deck-row-info">
                <div className="name">{c.name}</div>
                <ManaCost cost={c.manaCost} />
                <span className="sub">{c.typeLine}</span>
              </div>
              <button type="button" disabled={props.busy} aria-label={t("deck.add", { name: c.name })} onClick={() => add(c)}>
                {t("add.add")}
              </button>
            </li>
          ))}
      </ul>
    </section>
  );
}

function DeckSettings(props: {
  deckId: string;
  deck: DeckDetail["deck"];
  onDelete: () => void;
  deleting: boolean;
}) {
  const queryClient = useQueryClient();
  const { t } = useI18n();
  const { deck } = props;
  const [name, setName] = useState(deck.name);
  const [format, setFormat] = useState<DeckFormat>(deck.format);
  const [isPublic, setIsPublic] = useState(deck.isPublic);
  const save = useMutation({
    mutationFn: () => updateDeck(props.deckId, { name, format, isPublic }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["deck", props.deckId] });
      await queryClient.invalidateQueries({ queryKey: ["decks"] });
    },
  });
  return (
    <details className="settings">
      <summary>{t("deck.settings")}</summary>
      <form
        className="settings-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim()) save.mutate();
        }}
      >
        <label>
          {t("deck.name")}
          <input value={name} maxLength={100} onChange={(e) => setName(e.target.value)} />
        </label>
        <label>
          {t("deck.format")}
          <select value={format} onChange={(e) => setFormat(e.target.value as DeckFormat)}>
            {deckFormatSchema.options.map((f) => (
              <option key={f} value={f}>
                {formatLabel(f)}
              </option>
            ))}
          </select>
        </label>
        <label className="check">
          <input type="checkbox" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} /> {t("deck.publicDeck")}
        </label>
        <div className="settings-actions">
          <button type="submit" disabled={save.isPending || !name.trim()}>
            {t("common.save")}
          </button>
          <button
            type="button"
            className="danger"
            disabled={props.deleting}
            onClick={() => {
              if (window.confirm(t("deck.confirmDelete", { name: deck.name }))) props.onDelete();
            }}
          >
            {t("deck.delete")}
          </button>
        </div>
        {save.isSuccess && <p className="ok">{t("deck.saved")}</p>}
        {save.error && <p className="error">{save.error.message}</p>}
      </form>
    </details>
  );
}
