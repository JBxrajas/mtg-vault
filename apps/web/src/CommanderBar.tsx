import { hasPartnerAbility, type DeckCardEntry } from "@mtg-vault/shared";
import { CommanderChooser, type CommanderChoice } from "./CommanderChooser";
import { useI18n } from "./i18n";

/**
 * Choosing the commander. With none yet it is the first step: a visual chooser. A commander that can have a partner
 * offers a second chooser. Who the commander is shows in the deck's header.
 */
export function CommanderBar({ cards, busy, onChoose }: { cards: DeckCardEntry[]; busy: boolean; onChoose: (choice: CommanderChoice) => void }) {
  const { t } = useI18n();
  const commanders = cards.filter((c) => c.board === "commander");
  if (commanders.length === 0) {
    return (
      <section className="commander-setup" aria-label={t("commanderBar.label")}>
        <h2 className="group-title">{t("commanderBar.choose")}</h2>
        <p className="hint">{t("commanderBar.chooseHint")}</p>
        <CommanderChooser busy={busy} onChoose={onChoose} />
      </section>
    );
  }
  if (commanders.length > 1 || !hasPartnerAbility(commanders[0]!)) return null;
  return (
    <details className="partner-chooser">
      <summary>{t("commanderBar.addSecond")}</summary>
      <CommanderChooser existing={commanders} busy={busy} onChoose={onChoose} />
    </details>
  );
}
