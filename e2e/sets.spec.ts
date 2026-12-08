import { expect, test } from "@playwright/test";
import { commanderDeck, mockApi, picture } from "./support";

const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" };
const names = ["Plains", "Magik, Illyana Rasputin // Darkchild, Demon Uncaged", "Hela, Mistress of Darkness // Dark Tutor", "Opt", "Island", "Swamp", "Forest", "Mountain"];

test.beforeEach(async ({ page }) => {
  await mockApi(page, commanderDeck());
  const cards = names.map((name, i) => ({ printingId: `p${i}`, oracleId: `o${i}`, name, flavorName: null, collectorNumber: String(i + 1), lang: "en", rarity: "rare", typeLine: "Land", manaCost: null, cmc: 0, oracleText: null, colorIdentity: [], image: picture }));
  await page.route("http://localhost:3001/sets/blb/cards", (route) => route.fulfill({ headers: cors, json: { cards } }));
});

// A long name (a double-faced card has two) once widened its column and drew its picture over the neighbours.
for (const view of ["Art", "Cards"]) {
  test(`${view}: every picture is the same size, whatever the name's length`, async ({ page }) => {
    await page.goto("/#/sets/blb");
    await page.getByRole("button", { name: view, exact: true }).click();
    const tiles = page.locator(".set-gallery button");
    await expect(tiles).toHaveCount(names.length);
    const widths = await tiles.evaluateAll((all) => all.map((el) => Math.round(el.getBoundingClientRect().width)));
    expect(Math.max(...widths) - Math.min(...widths)).toBeLessThanOrEqual(1);
  });
}
