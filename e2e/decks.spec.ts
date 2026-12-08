import { expect, test } from "@playwright/test";
import { commanderDeck, mockApi, picture } from "./support";

const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" };

test.beforeEach(async ({ page }) => {
  await mockApi(page, commanderDeck());
  const deck = { ...commanderDeck().deck, cardCount: 100, commander: { name: "Iroh, Grand Lotus", colorIdentity: ["G", "R", "U"], image: picture } };
  await page.route("http://localhost:3001/decks", (route) => route.fulfill({ headers: cors, json: { decks: [deck] } }));
});

test("Delete sits under the progress bar, inside the card's margin", async ({ page }) => {
  await page.goto("/#/decks");
  const bar = (await page.locator(".deck-list .deck-progress").boundingBox())!;
  const button = (await page.locator(".deck-delete").boundingBox())!;
  expect(button.y).toBeGreaterThanOrEqual(bar.y + bar.height);
  expect(button.x + button.width).toBeLessThanOrEqual(bar.x + bar.width + 1);
});

test("the shade over the commander's art reaches the card's edges", async ({ page }) => {
  await page.goto("/#/decks");
  await expect(page.locator(".deck-card.has-art")).toHaveCSS("background-origin", /^border-box/);
});
