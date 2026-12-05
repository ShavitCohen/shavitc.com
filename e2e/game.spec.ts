import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { failOnPageErrors } from "./helpers";

// The e2e server is a non-production build (VERCEL_ENV is unset). features.game is
// on, so the Play section is shown the same as production (no "Preview only" note).
// The production side of the gate is checked by `npm run check:game-gating`.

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
  test("the Play section is visible without ?game=1 and is not marked preview-only", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("heading", { level: 1 }).waitFor();
    const play = page.locator("#play");
    await expect(play).toBeVisible();
    await expect(play).not.toContainText("Preview only");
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
    await expect(dialog.getByRole("button", { name: /Read all facts|See all facts/ })).toHaveCount(0);

    // Run into the first obstacle to reach the end screen.
    await dialog.getByRole("button", { name: /▶ Start/ }).click();
    await expect(dialog.locator(".game__end")).toBeVisible({ timeout: 30_000 });
    await expect(dialog.locator(".game__hud")).toBeHidden();
    await expect(dialog.locator(".game__foot")).toBeHidden();
    await scan("end");
    // Uncollected fact text must not leak into the end-screen DOM.
    const endHtml = await dialog.locator(".game__end").innerHTML();
    expect(endHtml).not.toMatch(/spiritual|political correctness|football is his passion/i);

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

test.describe("collected facts only", () => {
  test.skip(({ isMobile }) => isMobile, "one project is enough");

  test("the Play section has no See all / Read all facts control", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("#play")).toBeVisible();
    await expect(page.getByRole("button", { name: /Read all facts|See all facts/ })).toHaveCount(0);
    // Fact sentences are not in the first-load HTML.
    const html = await page.content();
    expect(html).not.toContain("I've worked remotely since 2020.");
    expect(html).not.toContain("I'm spiritual");
  });

  test("the end screen shows collected text and locked slots with no uncollected text", async ({ page }) => {
    await page.goto("/");
    await page.evaluate(() => localStorage.setItem("shavitc:game-facts", JSON.stringify(["fact-01", "fact-02"])));
    await openGame(page);
    await dismissRotateHint(page);
    await page.locator("dialog.game").getByRole("button", { name: /▶ Start/ }).click();
    const end = page.getByTestId("game-end");
    await expect(end).toBeVisible({ timeout: 30_000 });

    await expect(end.getByText("I've worked remotely since 2020.")).toBeVisible();
    await expect(end.getByText(/AI, robotics and space/)).toBeVisible();
    await expect(end.getByText("Locked")).toHaveCount(10);

    const html = await end.innerHTML();
    expect(html).not.toContain("I dance Brazilian Zouk");
    expect(html).not.toContain("Koh Phangan");
    expect(html).not.toContain("I'm spiritual");
    expect(html).not.toContain("political correctness");
    expect(html).not.toContain("football is his passion");
    expect(html).not.toMatch(/see all facts|read all facts/i);

    // Locked slots have no fact text in accessible names either.
    const lockedNames = await end.locator("li.is-locked").evaluateAll((els) =>
      els.flatMap((el) => [el.getAttribute("aria-label") ?? "", el.textContent ?? ""]),
    );
    for (const name of lockedNames) {
      expect(name).not.toMatch(/Zouk|spiritual|Koh Phangan|football|authenticity|optimist/i);
    }
  });
});
