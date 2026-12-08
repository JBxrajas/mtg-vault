import { expect, test } from "@playwright/test";
import { commanderDeck, mockApi } from "./support";

test.beforeEach(async ({ page }) => {
  await mockApi(page, commanderDeck());
});

// The commander bar is the computer's; a phone has a compact header instead.
const onlyDesktop = (project: string) => test.skip(project !== "desktop", "the commander bar is not on a phone");

test("the page does not scroll sideways", async ({ page }) => {
  await page.goto("/#/decks/d1");
  await expect(page.locator(".deck-line").first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test("the commander stays in view below the top bar while the deck scrolls", async ({ page }, info) => {
  onlyDesktop(info.project.name);
  await page.goto("/#/decks/d1");
  const bar = page.getByRole("region", { name: "Deck commander" });
  await expect(bar).toBeVisible();

  await page.mouse.wheel(0, 1500);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(500);

  const topbar = await page.locator(".topbar").boundingBox();
  const box = await bar.boundingBox();
  expect(topbar && box).toBeTruthy();
  // Not hidden behind the top bar: it starts where the top bar ends (a pixel of rounding allowed)...
  expect(box!.y).toBeGreaterThanOrEqual(topbar!.y + topbar!.height - 1);
  expect(box!.y).toBeLessThan(topbar!.y + topbar!.height + 40);
  // ...and what is under its centre is the bar itself, not something drawn over it.
  const covered = await bar.evaluate((el) => {
    const r = el.getBoundingClientRect();
    const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return !el.contains(top);
  });
  expect(covered).toBe(false);
});

test("the commander is still there on the other board tabs", async ({ page }, info) => {
  onlyDesktop(info.project.name);
  await page.goto("/#/decks/d1");
  await page.getByRole("button", { name: /Sideboard/ }).click();
  await expect(page.getByRole("region", { name: "Deck commander" })).toContainText("Iroh, Grand Lotus");
});

test("on a phone the cards start on the first screen, and a tap opens the card's sheet", async ({ page }, info) => {
  test.skip(info.project.name !== "phone", "the phone layout");
  await page.goto("/#/decks/d1");
  await expect(page.locator(".deck-compact")).toContainText("Iroh, Grand Lotus");
  const first = page.locator(".deck-line").first();
  // Before this layout the first card started about 700 px down.
  expect((await first.boundingBox())!.y).toBeLessThan(420);
  // A long name keeps its own line: cost and badge are under it, not beside it.
  const name = (await page.locator(".line-name").first().boundingBox())!;
  expect(await page.locator(".line-name").first().evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  expect(name.width).toBeGreaterThan(200);
  expect((await page.locator(".line-open").first().boundingBox())!.height).toBeGreaterThanOrEqual(44);

  await page.getByRole("button", { name: /^Filler 0, .* open/ }).click();
  const sheet = page.getByRole("dialog", { name: "Filler 0" });
  const panel = (await sheet.locator(".sheet").boundingBox())!;
  expect(panel.y + panel.height).toBeLessThanOrEqual(801);
  expect(panel.width).toBeLessThanOrEqual(390);
  await sheet.getByRole("button", { name: "Enlarge Filler 0" }).click();
  await expect(page.locator(".preview-dialog img")).toBeVisible();
});

test("the gallery shows the cards three across on a phone and fits the window", async ({ page }, info) => {
  await page.goto("/#/decks/d1");
  await page.getByRole("button", { name: "Gallery" }).click();
  const tiles = page.locator(".deck-gallery:visible").last().locator(".deck-tile");
  const [a, b, c, d] = await Promise.all([0, 1, 2, 3].map(async (i) => (await tiles.nth(i).boundingBox())!));
  if (info.project.name === "phone") {
    expect(b!.y).toBe(a!.y);
    expect(c!.y).toBe(a!.y);
    expect(d!.y).toBeGreaterThan(a!.y);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test("on a computer the card's picture grows on hover", async ({ page }, info) => {
  onlyDesktop(info.project.name);
  await page.goto("/#/decks/d1");
  const row = page.locator(".deck-line", { hasText: "Filler 0" });
  await row.evaluate((el) => el.scrollIntoView({ block: "center" })); // clear of the sticky bars
  await row.locator(".thumb-wrap > img").first().hover();
  const floating = page.locator(".floating-preview");
  await expect(floating).toBeVisible();
  const box = (await floating.boundingBox())!;
  expect(box.width).toBeGreaterThan(250);
  expect(box.x + box.width).toBeLessThanOrEqual(1280);
  expect(box.y + box.height).toBeLessThanOrEqual(800);
});

test("a group folds away", async ({ page }) => {
  await page.goto("/#/decks/d1");
  const rows = page.locator(".deck-line", { hasText: "Filler 0" });
  await expect(rows).toBeVisible();
  await page.getByRole("button", { name: /^Creature/ }).click();
  await expect(rows).toBeHidden();
});

test("on a phone the view switch lines up with Collapse all", async ({ page }, info) => {
  test.skip(info.project.name !== "phone", "on a computer the switch is in the header");
  await page.goto("/#/decks/d1");
  await expect(page.locator(".deck-line").first()).toBeVisible();
  const middle = async (selector: string) => {
    const box = (await page.locator(selector).first().boundingBox())!;
    return box.y + box.height / 2;
  };
  expect(Math.abs((await middle(".deck-view ~ div > button.link")) - (await middle(".deck-view")))).toBeLessThanOrEqual(2);
});

const views = [
  ["Panel", ".deck-line"],
  ["Columns", ".deck-names li"],
  ["Stacks", ".deck-stack li"],
  ["Gallery", ".deck-tile"],
] as const;

for (const [name, item] of views) {
  test(`on a computer the ${name} view starts on the first screen and fits the window`, async ({ page }, info) => {
    onlyDesktop(info.project.name);
    await page.goto("/#/decks/d1");
    await page.getByRole("button", { name, exact: true }).click();
    // The first card used to start about 700 px down.
    expect((await page.locator(item).first().boundingBox())!.y).toBeLessThan(420);
    const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
    expect(await fits()).toBe(true);
    // Whatever is beside the cards stays beside them.
    const clear = await page.evaluate(() => {
      const side = document.querySelector(".deck-side, .deck-preview");
      if (!side) return true;
      const edge = document.querySelector(".deck-main")!.getBoundingClientRect().left;
      return [side, ...side.querySelectorAll("*")].every((el) => el.getBoundingClientRect().right <= edge);
    });
    expect(clear).toBe(true);
    await page.setViewportSize({ width: 800, height: 800 });
    await expect(page.locator(item).first()).toBeVisible();
    expect(await fits()).toBe(true);
  });
}
