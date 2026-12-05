import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { failOnPageErrors } from "./helpers";

// The e2e server is a non-production build (VERCEL_ENV is unset), so the game is
// "preview only": hidden until ?game=1. The production side of the gate is checked
// by `npm run check:game-gating` (a VERCEL_ENV=production build) in ci-local.

async function openGame(page: Page) {
  await page.goto("/?game=1");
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
  test("without ?game=1 the Play section and its placeholder facts are not on the page", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("heading", { level: 1 }).waitFor();
    await expect(page.locator("#play")).toHaveCount(0);
    await expect(page.locator("body")).not.toContainText("Placeholder fact");
    await expect(page.locator("dialog.game")).toHaveCount(0);
  });

  test("with ?game=1 on a non-production build the Play section appears, marked preview only", async ({ page }) => {
    await page.goto("/?game=1");
    const play = page.locator("#play");
    await expect(play).toBeVisible();
    await expect(play).toContainText("Preview only");
    await expect(play.getByRole("button", { name: /Insert coin/ })).toBeVisible();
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
    await page.goto("/?game=1");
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
