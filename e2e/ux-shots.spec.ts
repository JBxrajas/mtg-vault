import { test, type Page } from "@playwright/test";
import { writeFile } from "node:fs/promises";
import { commanderDeck, mockApi } from "./support";

// Not a check: it photographs the main screens for a UX audit (see the ux-auditor agent) and records the controls
// smaller than a finger. Skipped unless asked for: `UX_SHOTS=1 pnpm exec playwright test ux-shots`.
// UX_LANG (default es) and UX_THEME (light or dark, default light) pick what is photographed.
test.skip(!process.env.UX_SHOTS, "only on demand");

const lang = process.env.UX_LANG ?? "es";
const theme = process.env.UX_THEME === "dark" ? "dark" : "light";
test.use({ colorScheme: theme });

async function shot(page: Page, project: string, name: string) {
  await page.waitForTimeout(250);
  const base = `test-results/ux/${project}-${theme}-${lang}-${name}`;
  await page.screenshot({ path: `${base}.png` });
  const small = await page.evaluate(() =>
    [...document.querySelectorAll("button, a[href], input, select, summary")]
      .map((el) => ({ el, r: el.getBoundingClientRect() }))
      .filter(({ r }) => r.width > 0 && r.height > 0 && (r.height < 40 || r.width < 40))
      .map(({ el, r }) => `${el.tagName.toLowerCase()}.${el.className} "${(el.textContent ?? "").trim().slice(0, 30)}" ${Math.round(r.width)}x${Math.round(r.height)}`),
  );
  await writeFile(`${base}.small-targets.txt`, small.join("\n"));
}

const screens: [string, (page: Page) => Promise<void>][] = [
  ["search", async (page) => void (await page.goto("/#/search"))],
  ["search-results", async (page) => { await page.goto("/#/search"); await page.locator("input.search").fill("iroh"); await page.locator(".tile-btn").first().waitFor(); }],
  ["card-detail", async (page) => { await page.goto("/#/search"); await page.locator("input.search").fill("iroh"); await page.locator(".tile-btn").first().click(); await page.locator(".detail").waitFor(); }],
  ["sets", async (page) => { await page.goto("/#/sets"); await page.locator(".set-card").first().waitFor(); }],
  ["set", async (page) => { await page.goto("/#/sets/blb"); await page.locator(".set-gallery button").first().waitFor(); }],
  ["collection", async (page) => { await page.goto("/#/collection"); await page.locator(".stats").first().waitFor(); }],
  ["collection-filters", async (page) => { await page.goto("/#/collection"); await page.locator(".filters-toggle").click(); }],
  ["decks", async (page) => { await page.goto("/#/decks"); await page.locator("h1").first().waitFor(); }],
  ["deck", async (page) => { await page.goto("/#/decks/d1"); await page.locator(".deck-main").waitFor(); }],
  ["deck-scrolled", async (page) => { await page.goto("/#/decks/d1"); await page.locator(".deck-main").waitFor(); await page.mouse.wheel(0, 1400); }],
  ["deck-gallery", async (page) => { await page.goto("/#/decks/d1"); await page.locator(".deck-view button").nth(1).click(); }],
  ["deck-card-sheet", async (page) => { await page.goto("/#/decks/d1"); await page.locator(".line-open").first().click(); await page.locator(".sheet").waitFor(); }],
  ["scan", async (page) => void (await page.goto("/#/scan"))],
  ["appearance", async (page) => void (await page.goto("/#/appearance"))],
];

for (const [name, open] of screens) {
  test(name, async ({ page }, info) => {
    await page.addInitScript((l) => localStorage.setItem("mtg-vault.locale", l), lang);
    await mockApi(page, commanderDeck());
    await open(page);
    await shot(page, info.project.name, name);
  });
}
