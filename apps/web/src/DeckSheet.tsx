import { useEffect, type ReactNode } from "react";
import { useI18n } from "./i18n";

/** A panel that rises from the bottom on a phone and sits in the middle on a computer. Escape or a tap outside closes it. */
export function DeckSheet({ label, onClose, children }: { label: string; onClose: () => void; children: ReactNode }) {
  const { t } = useI18n();
  useEffect(() => {
    // The enlarged card, open on top of the sheet, handles Escape itself.
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !document.querySelector(".preview-dialog") && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="overlay sheet-overlay" role="dialog" aria-modal="true" aria-label={label} onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <header>
          <h2>{label}</h2>
          <button type="button" className="close" autoFocus aria-label={t("detail.close")} onClick={onClose}>
            ×
          </button>
        </header>
        {children}
      </div>
    </div>
  );
}
