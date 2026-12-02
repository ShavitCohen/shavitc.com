import { expect, test, type CDPSession, type Page } from "@playwright/test";
import { failOnPageErrors } from "./helpers";

const status = (page: Page) => page.locator("[data-ml-status]");
const trackX = (page: Page) =>
  page.locator("ol.mergeline__track").evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m41);

async function openMergeLine(page: Page) {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-scenes", "on");
  await expect(page.locator("section.mergeline")).toHaveClass(/is-scene/);
  const top = await page.locator("section.mergeline").evaluate((el) => el.getBoundingClientRect().top + scrollY);
  await page.evaluate((y) => window.scrollTo(0, y), top);
  await page.waitForTimeout(900);
}

async function swipe(cdp: CDPSession, x0: number, x1: number, y = 500) {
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

test.describe("merge line: horizontal track on every viewport", () => {
  for (const size of [
    { width: 1440, height: 900 },
    { width: 1440, height: 700 },
    { width: 1366, height: 768 },
    { width: 1280, height: 720 },
    { width: 390, height: 844 },
    { width: 390, height: 660 },
    { width: 360, height: 640 },
  ]) {
    test(`track moves with scroll at ${size.width}x${size.height}`, async ({ page }) => {
      await page.setViewportSize(size);
      await openMergeLine(page);
      const start = await trackX(page);
      await page.evaluate(() => window.scrollBy(0, 1200));
      await page.waitForTimeout(1200);
      const later = await trackX(page);
      expect(later, "the pinned track slides sideways as you scroll").toBeLessThan(start - 80);
    });
  }
});

test.describe("merge line: aligned station tops", () => {
  for (const size of [
    { width: 1440, height: 900 },
    { width: 1366, height: 768 },
    { width: 390, height: 844 },
  ]) {
    test(`index, label and detail share one top at ${size.width}x${size.height}`, async ({ page }) => {
      await page.setViewportSize(size);
      await openMergeLine(page);
      await page.evaluate(() => window.scrollBy(0, 800));
      await page.waitForTimeout(1200);
      const rows = await page.evaluate(() => {
        const cards = [...document.querySelectorAll<HTMLElement>("ol.mergeline__track > li.station")];
        const top = (el: Element | null) => (el ? Math.round(el.getBoundingClientRect().top) : null);
        return cards.map((card) => ({
          index: top(card.querySelector(".station__index")),
          label: top(card.querySelector(".station__label")),
          detail: top(card.querySelector(".station__detail")),
          width: Math.round(card.getBoundingClientRect().width),
        }));
      });
      expect(rows.length).toBe(6);
      for (const key of ["index", "label", "detail"] as const) {
        const values = rows.map((row) => row[key]).filter((v): v is number => v !== null);
        expect(Math.max(...values) - Math.min(...values), key).toBeLessThanOrEqual(2);
      }
      const widths = rows.map((row) => row.width);
      expect(Math.max(...widths) - Math.min(...widths)).toBeLessThanOrEqual(2);
    });
  }
});

test.describe("merge line: swipe and buttons (touch)", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name !== "mobile", "touch only");
  });

  test("swipe left and right changes station, buttons work, hint fades, vertical scroll still scrolls", async ({ page }) => {
    const check = failOnPageErrors(page);
    await openMergeLine(page);
    const cdp = await page.context().newCDPSession(page);
    const hint = page.locator("[data-ml-hint]");
    await expect(hint).toBeVisible();

    const label0 = await status(page).textContent();
    const y0 = await page.evaluate(() => scrollY);
    await swipe(cdp, 310, 80);
    await expect.poll(() => status(page).textContent()).not.toBe(label0);
    const label1 = await status(page).textContent();
    expect(await page.evaluate(() => scrollY)).toBeGreaterThan(y0 + 80);
    await expect(hint).toHaveCSS("opacity", "0");

    await swipe(cdp, 80, 310);
    await expect.poll(() => status(page).textContent()).toBe(label0);

    await page.locator("[data-ml-next]").click();
    await expect.poll(() => status(page).textContent()).toBe(label1);
    await page.locator("[data-ml-prev]").click();
    await expect.poll(() => status(page).textContent()).toBe(label0);

    const before = await page.evaluate(() => scrollY);
    await dragUp(cdp);
    await page.waitForTimeout(900);
    expect(await page.evaluate(() => scrollY)).toBeGreaterThan(before + 80);
    check();
  });
});

test("reduced motion keeps the merge line as a static list", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator("html")).not.toHaveAttribute("data-scenes", "on");
  await expect(page.locator("section.mergeline")).not.toHaveClass(/is-scene/);
  await expect(page.locator("ol.mergeline__track > li")).toHaveCount(6);
  await expect(page.locator("[data-ml-hint]")).toBeHidden();
});
