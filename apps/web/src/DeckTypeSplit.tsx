import { groupByCategory, type DeckCardEntry } from "@mtg-vault/shared";
import { useI18n } from "./i18n";

/** How the cards divide among types: a bar of coloured segments with a legend. */
export function DeckTypeSplit({ cards }: { cards: DeckCardEntry[] }) {
  const { t } = useI18n();
  const groups = groupByCategory(cards);
  if (groups.length === 0) return null;
  return (
    <div className="type-split">
      <div className="type-bar" aria-hidden="true">
        {groups.map((g) => (
          <span key={g.category} data-cat={g.category} style={{ flexGrow: g.count }} title={`${t(`category.${g.category}`)}: ${g.count}`} />
        ))}
      </div>
      <ul className="type-legend" aria-label={t("deck.composition")}>
        {groups.map((g) => (
          <li key={g.category} data-cat={g.category}>
            <span className="dot" aria-hidden="true" />
            {t(`category.${g.category}`)} <b>{g.count}</b>
          </li>
        ))}
      </ul>
    </div>
  );
}
