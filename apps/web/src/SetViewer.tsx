import type { SetCard } from "@mtg-vault/shared";
import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { CardDetail } from "./CardDetail";
import { FlipButton } from "./CardPreview";
import { useI18n } from "./i18n";

export type SetView = "art" | "cards";

/** One card of the gallery up close, with the others a key press or a button away. */
export function SetViewer(props: { cards: SetCard[]; index: number; view: SetView; onIndex: (index: number) => void; onClose: () => void }) {
  const { cards, index, view, onIndex, onClose } = props;
  const { t } = useI18n();
  const card = cards[index]!;
  const [editions, setEditions] = useState(false);
  const [back, setBack] = useState(false);
  const go = (step: number) => {
    setBack(false);
    onIndex((index + step + cards.length) % cards.length);
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // The editions dialog sits on top and has the keyboard while it is open.
      if (editions) {
        if (e.key === "Escape") setEditions(false);
        return;
      }
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft") go(-1);
      if (e.key === "ArrowRight") go(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
  const name = card.flavorName ?? card.name;
  // A card turned over shows the whole face: only the front has its art cropped.
  const src = !card.image ? null : back && card.image.back ? card.image.back.normal : view === "art" ? card.image.artCrop : card.image.normal;
  return (
    <>
      <div className="overlay center" role="dialog" aria-label={name} onClick={onClose}>
        <div className={view === "art" && !back ? "viewer wide" : "viewer"} onClick={(e) => e.stopPropagation()}>
          <header>
            <div>
              <h2>{name}</h2>
              <span className="sub">
                {[card.flavorName ? card.name : null, `#${card.collectorNumber}`, card.typeLine].filter(Boolean).join(" · ")}
              </span>
            </div>
            <button type="button" className="close" autoFocus aria-label={t("detail.close")} onClick={onClose}>
              ×
            </button>
          </header>
          {src ? <img src={src} alt={name} /> : <p className="hint">{t("set.noImage")}</p>}
          {card.image?.back && <FlipButton name={name} back={back} onClick={() => setBack(!back)} />}
          <div className="viewer-nav">
            <button type="button" aria-label={t("set.viewer.prev")} onClick={() => go(-1)}>
              ‹
            </button>
            <span>{t("set.viewer.position", { position: index + 1, total: cards.length })}</span>
            <button type="button" aria-label={t("set.viewer.next")} onClick={() => go(1)}>
              ›
            </button>
          </div>
          <div className="viewer-actions">
            <button type="button" onClick={() => setEditions(true)}>
              {t("set.viewer.editions")}
            </button>
            <Link to="/art/$printingId" params={{ printingId: card.printingId }} target="_blank">
              {t("set.viewer.hires")} ↗
            </Link>
          </div>
        </div>
      </div>
      {editions && (
        <CardDetail
          key={card.printingId}
          printingId={card.printingId}
          card={{ ...card, similarity: 0 }}
          onClose={() => setEditions(false)}
        />
      )}
    </>
  );
}
