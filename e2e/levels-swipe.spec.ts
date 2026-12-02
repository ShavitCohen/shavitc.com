import { expect, test, type CDPSession, type Page } from "@playwright/test";
import { failOnPageErrors } from "./helpers";

const hud = (page: Page) => page.locator("[data-levels-status]");
const trackX = (page: Page) =>
  page.locator("ol.levels__track").evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m41);

async function openLevels(page: Page) {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-scenes", "on");
  await expect(page.locator("section.levels")).toHaveClass(/is-scene/);
  const top = await page.locator("section.levels").evaluate((el) => el.getBoundingClientRect().top + scrollY);
  await page.evaluate((y) => window.scrollTo(0, y), top);
  await page.waitForTimeout(900);
}

async function swipe(cdp: CDPSession, x0: number, x1: number, y = 380) {
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: x0, y }] });
  for (let i = 1; i <= 8; i++) {
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x: x0 + ((x1 - x0) * i) / 8, y: y + i / 2 }],
    });
  }
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
}

async function dragUp(cdp: CDPSession) {
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: 195, y: 650 }] });
  for (let i = 1; i <= 10; i++) {
    await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: 195 + (i % 2), y: 650 - i * 36 }] });
  }
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
}

test.describe("levels: horizontal track on every viewport", () => {
  for (const size of [
    { width: 1440, height: 900 },
    { width: 1440, height: 700 },
    { width: 1280, height: 720 },
    { width: 390, height: 844 },
    { width: 390, height: 660 },
    { width: 360, height: 640 },
  ]) {
    test(`track moves with scroll at ${size.width}x${size.height}`, async ({ page }) => {
      await page.setViewportSize(size);
      await openLevels(page);
      const start = await trackX(page);
      await page.evaluate(() => window.scrollBy(0, 1200));
      await page.waitForTimeout(1200);
      const later = await trackX(page);
      expect(later, "the pinned track slides sideways as you scroll").toBeLessThan(start - 200);
    });
  }
});

test.describe("levels: swipe and buttons (touch)", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name !== "mobile", "touch only");
  });

  test("swipe left and right changes level, buttons work, hint fades, vertical scroll still scrolls", async ({ page }) => {
    const check = failOnPageErrors(page);
    await openLevels(page);
    const cdp = await page.context().newCDPSession(page);
    const hint = page.locator("[data-levels-hint]");
    await expect(hint).toBeVisible();

    const label0 = await hud(page).textContent();
    const y0 = await page.evaluate(() => scrollY);
    await swipe(cdp, 310, 80);
    await expect.poll(() => hud(page).textContent()).not.toBe(label0);
    const label1 = await hud(page).textContent();
    expect(await page.evaluate(() => scrollY)).toBeGreaterThan(y0 + 100);
    await expect(hint).toHaveCSS("opacity", "0");

    await swipe(cdp, 80, 310);
    await expect.poll(() => hud(page).textContent()).toBe(label0);

    await page.locator("[data-levels-next]").click();
    await expect.poll(() => hud(page).textContent()).toBe(label1);
    await page.locator("[data-levels-prev]").click();
    await expect.poll(() => hud(page).textContent()).toBe(label0);

    // A mostly vertical drag is left to the browser: the page scrolls, no level jump from the swipe code.
    const before = await page.evaluate(() => scrollY);
    await dragUp(cdp);
    await page.waitForTimeout(900);
    expect(await page.evaluate(() => scrollY)).toBeGreaterThan(before + 100);
    check();
  });

  test("the active level sits fully inside the viewport at rest", async ({ page }) => {
    for (const size of [{ width: 390, height: 844 }, { width: 390, height: 660 }, { width: 320, height: 700 }]) {
      await page.setViewportSize(size);
      await openLevels(page);
      await page.locator("[data-levels-next]").click();
      await page.waitForTimeout(900);
      const box = await page.evaluate(() => {
        const tag = document.querySelector<HTMLElement>("li.level.is-active .level__tag, li.level.is-active .level__role");
        const detail = document.querySelector<HTMLElement>("li.level.is-active .level__detail");
        return {
          left: tag?.getBoundingClientRect().left ?? -1,
          right: detail?.getBoundingClientRect().right ?? 9999,
          width: innerWidth,
        };
      });
      expect(box.left, `${size.width}: left`).toBeGreaterThanOrEqual(12);
      expect(box.right, `${size.width}: right`).toBeLessThanOrEqual(box.width - 8);
    }
  });
});

test.describe("levels: aligned card tops", () => {
  for (const size of [
    { width: 1440, height: 900 },
    { width: 1366, height: 768 },
    { width: 390, height: 844 },
  ]) {
    test(`label, logo, role and body share one top at ${size.width}x${size.height}`, async ({ page }) => {
      await page.setViewportSize(size);
      await openLevels(page);
      await page.evaluate(() => window.scrollBy(0, 1100));
      await page.waitForTimeout(1200);
      const rows = await page.evaluate(() => {
        const cards = [...document.querySelectorAll<HTMLElement>("ol.levels__track > li.level:not(.level--origins)")];
        const top = (el: Element | null) => (el ? Math.round(el.getBoundingClientRect().top) : null);
        return cards.map((card) => ({
          tag: top(card.querySelector(".level__tag")),
          org: top(card.querySelector(".level__org")),
          role: top(card.querySelector(".level__role")),
          detail: top(card.querySelector(".level__detail")),
          width: Math.round(card.getBoundingClientRect().width),
          flag: card.querySelector(".level__flag")?.getBoundingClientRect().height ?? 0,
        }));
      });
      expect(rows.length).toBeGreaterThan(2);
      for (const key of ["tag", "org", "role", "detail"] as const) {
        const values = rows.map((row) => row[key]).filter((v): v is number => v !== null);
        expect(Math.max(...values) - Math.min(...values), key).toBeLessThanOrEqual(2);
      }
      const widths = rows.map((row) => row.width);
      expect(Math.max(...widths) - Math.min(...widths)).toBeLessThanOrEqual(2);
      const flags = rows.map((row) => row.flag);
      expect(Math.max(...flags) - Math.min(...flags)).toBeLessThanOrEqual(2);
    });
  }
});
