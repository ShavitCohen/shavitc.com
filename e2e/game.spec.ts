import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { failOnPageErrors } from "./helpers";

// The e2e server is a non-production build (VERCEL_ENV is unset), so the game is
// shown by default (with a "Preview only" note). The production side of the gate
// is checked by `npm run check:game-gating` (a VERCEL_ENV=production build) in ci-local.

async function openGame(page: Page) {
  await page.goto("/");
  const play = page.locator("#play");
  await expect(play).toBeVisible();
  await play.getByRole("button", { name: /Insert coin/ }).click();
  await expect(page.locator("dialog.game[open]")).toBeVisible();
}

async function dismissRotateHint(page: Page) {
  const hint = page.getByTestId("rotate-hint");
  if (await hint.isVisible()) await hint.getByRole("button", { name: "Play anyway" }).click();
}

test.describe("career runner gating", () => {
  test("on a non-production build the Play section is visible without ?game=1, marked preview only", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("heading", { level: 1 }).waitFor();
    const play = page.locator("#play");
    await expect(play).toBeVisible();
    await expect(play).toContainText("Preview only");
    await expect(play.getByRole("button", { name: /Insert coin/ })).toBeVisible();
    await expect(page.locator("dialog.game")).toHaveCount(0);
  });
});

test.describe("career runner overlay (desktop)", () => {
  test.skip(({ isMobile }) => isMobile, "keyboard flow is covered on desktop; phones have their own test");

  test("opens, starts, pauses, closes, and gives focus back; sound is off by default", async ({ page }) => {
    const done = failOnPageErrors(page);
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await openGame(page);
    const dialog = page.locator("dialog.game");

    // Sound is off by default and the pref is not stored as "on".
    const sound = dialog.getByRole("button", { name: /Sound/ });
    await expect(sound).toHaveAttribute("aria-pressed", "false");
    expect(await page.evaluate(() => localStorage.getItem("shavitc:game-sound"))).not.toBe("on");

    // Smooth scrolling is paused while the overlay is open.
    await expect(page.locator("html")).toHaveAttribute("data-scroll-locked", "");

    await dialog.getByRole("button", { name: /▶ Start/ }).click();
    await expect(dialog.getByRole("button", { name: /Pause/ })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog.locator(".game__panel").getByRole("button", { name: /Resume/ })).toBeVisible();
    await dialog.getByRole("button", { name: "Exit" }).click();

    await expect(dialog).toHaveCount(0);
    await expect(page.locator("html")).not.toHaveAttribute("data-scroll-locked", "");
    await expect(page.locator("#play").getByRole("button", { name: /Insert coin/ })).toBeFocused();
    done();
  });

  test("the sound toggle turns sound on and remembers it", async ({ page }) => {
    await openGame(page);
    const sound = page.locator("dialog.game").getByRole("button", { name: /Sound/ });
    await sound.click();
    await expect(sound).toHaveAttribute("aria-pressed", "true");
    expect(await page.evaluate(() => localStorage.getItem("shavitc:game-sound"))).toBe("on");
    await sound.click();
    await expect(sound).toHaveAttribute("aria-pressed", "false");
  });

  test("Lenis smooth scrolling does not move the page behind the overlay", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-scenes", "on");
    await page.locator("#play").scrollIntoViewIfNeeded();
    await page.locator("#play").getByRole("button", { name: /Insert coin/ }).click();
    await expect(page.locator("dialog.game[open]")).toBeVisible();
    const before = await page.evaluate(() => window.scrollY);
    await page.mouse.move(700, 450);
    await page.mouse.wheel(0, 900);
    await page.waitForTimeout(600);
    expect(await page.evaluate(() => window.scrollY)).toBe(before);
  });

  test("axe: no violations on the title, facts list and end screens", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openGame(page);
    const dialog = page.locator("dialog.game");
    const scan = async (label: string) => {
      const results = await new AxeBuilder({ page }).include("dialog.game").analyze();
      expect(results.violations, `${label}: ${JSON.stringify(results.violations, null, 2)}`).toEqual([]);
    };
    await scan("title");

    await dialog.getByRole("button", { name: "Read all facts" }).click();
    await expect(dialog.getByText("All facts about Shavit")).toBeVisible();
    await expect(dialog.locator(".game__hud")).toBeHidden(); // the night HUD is hidden on the light screens
    await scan("facts");
    await dialog.getByRole("button", { name: "← Back" }).click();

    // Run into the first obstacle to reach the end screen.
    await dialog.getByRole("button", { name: /▶ Start/ }).click();
    await expect(dialog.locator(".game__end")).toBeVisible({ timeout: 30_000 });
    await expect(dialog.locator(".game__hud")).toBeHidden();
    await expect(dialog.locator(".game__foot")).toBeHidden();
    await scan("end");

    // The level line keeps the company name on one line.
    const nowrap = dialog.locator(".game__nowrap");
    const box = await nowrap.boundingBox();
    const lineHeight = await nowrap.evaluate((el) => parseFloat(getComputedStyle(el).lineHeight) || el.getBoundingClientRect().height);
    expect(box!.height).toBeLessThanOrEqual(lineHeight * 1.6);
  });
});

test.describe("career runner on a phone", () => {
  test.skip(({ isMobile }) => !isMobile, "portrait phone only");

  test("portrait shows a rotate hint with a Play anyway option", async ({ page }) => {
    await openGame(page);
    const hint = page.getByTestId("rotate-hint");
    await expect(hint).toBeVisible();
    await expect(hint).toContainText("Rotate your phone");
    const results = await new AxeBuilder({ page }).include("dialog.game").analyze();
    expect(results.violations, JSON.stringify(results.violations, null, 2)).toEqual([]);
    await hint.getByRole("button", { name: "Play anyway" }).click();
    await expect(hint).toBeHidden();
    await page.locator("dialog.game").getByRole("button", { name: /▶ Start/ }).click();
    await expect(page.locator("dialog.game").getByRole("button", { name: /Pause/ })).toBeVisible();
  });

  test("landscape has no rotate hint", async ({ page }) => {
    await page.setViewportSize({ width: 844, height: 390 });
    await openGame(page);
    await expect(page.getByTestId("rotate-hint")).toBeHidden();
    await dismissRotateHint(page);
  });
});

test.describe("end screen scrolls on short landscape phones", () => {
  // Run once, from the desktop project, at real phone-landscape sizes with touch.
  test.skip(({ isMobile }) => isMobile, "run from the desktop project at landscape sizes");
  test.use({ hasTouch: true });

  async function openEndScreen(page: Page) {
    await openGame(page);
    await dismissRotateHint(page);
    await page.locator("dialog.game").getByRole("button", { name: /▶ Start/ }).click();
    await expect(page.getByTestId("game-end")).toBeVisible({ timeout: 30_000 });
  }

  /** A real wheel or Chrome scroll gesture on the end screen, not element.scrollTo(). */
  async function scrollEnd(page: Page, dy: number) {
    const end = page.getByTestId("game-end");
    const box = await end.boundingBox();
    if (!box) throw new Error("end screen has no box");
    const x = box.x + box.width / 2;
    const y = box.y + Math.min(box.height * 0.55, box.height - 20);
    await page.mouse.move(x, y);
    const steps = Math.max(3, Math.ceil(Math.abs(dy) / 240));
    for (let i = 0; i < steps; i++) await page.mouse.wheel(0, Math.sign(dy) * 240);
    // Touch-like scroll gesture (Chromium). yDistance is negative to scroll down.
    const session = await page.context().newCDPSession(page);
    await session.send("Input.synthesizeScrollGesture", {
      x,
      y,
      yDistance: -Math.abs(dy),
      speed: 1200,
    });
  }

  for (const vp of [
    { width: 844, height: 390 },
    { width: 740, height: 360 },
  ] as const) {
    test(`${vp.width}×${vp.height}: a touch or wheel scroll reaches Share and Hire Player 1`, async ({ page }) => {
      await page.setViewportSize(vp);
      await openEndScreen(page);

      const end = page.getByTestId("game-end");
      const share = page.locator("dialog.game").getByRole("button", { name: /Share/ });
      const hire = page.locator("dialog.game").getByRole("link", { name: /Hire Player 1/ });
      const close = page.locator("dialog.game").getByRole("button", { name: "Close game" });

      await expect(close).toBeInViewport();

      const before = await end.evaluate((el) => ({ top: el.scrollTop, max: el.scrollHeight - el.clientHeight }));
      expect(before.max, "the end screen must overflow so it can scroll").toBeGreaterThan(8);

      // Scroll toward the bottom with a real wheel/drag, not element.scrollTo().
      await scrollEnd(page, before.max + 400);

      const after = await end.evaluate((el) => el.scrollTop);
      expect(after, "wheel or drag should move the end screen").toBeGreaterThan(before.top + 8);

      await expect(share).toBeInViewport();
      await expect(hire).toBeInViewport();
      await expect(close).toBeInViewport();
    });
  }
});
