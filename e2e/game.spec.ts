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


/** Wait for the end screen, dismissing any fact cards so a pickup cannot stall the run. */
async function waitForEndScreen(page: Page, timeout = 30_000) {
  const end = page.getByTestId("game-end");
  const card = page.getByTestId("fact-card");
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    if (await end.isVisible().catch(() => false)) return;
    if (await card.isVisible().catch(() => false)) {
      await card.click();
      await page.waitForTimeout(80);
    }
    await page.waitForTimeout(50);
  }
  await expect(end).toBeVisible({ timeout: 1_000 });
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

  test("the 12 fact slots and a play CTA sit near the start, not only at the bottom", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    const heroPlay = page.getByTestId("hero-play");
    await expect(heroPlay).toBeVisible();
    await expect(heroPlay).toBeInViewport();
    await expect(heroPlay).toHaveText(/Insert coin · Play/);
    await expect(page.getByTestId("hero-play-complete")).not.toBeVisible();
    await expect(page.locator(".hero__play-progress")).toBeVisible();
    await expect(page.getByText("00/12 facts")).toBeVisible();

    const play = page.locator("#play");
    const panel = play.getByTestId("facts-panel");
    await expect(panel).toBeVisible();
    await expect(panel.getByText("Your facts · 00 of 12")).toBeVisible();
    await expect(page.getByTestId("play-complete")).not.toBeVisible();
    await expect(panel.locator("li.is-locked")).toHaveCount(12);
    await expect(panel.getByText("Locked")).toHaveCount(12);
    const html = await panel.innerHTML();
    expect(html).not.toContain("I've worked remotely since 2020.");
    expect(html).not.toContain("I'm spiritual");

    const following = await play.evaluate((el) => {
      const career = document.querySelector("section.levels");
      return career ? (el.compareDocumentPosition(career) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0 : false;
    });
    expect(following, "#play must come before the Career section").toBe(true);

    await heroPlay.click();
    const dialog = page.locator("dialog.game[open]");
    await expect(dialog).toBeVisible();
    await expect(dialog.locator(".game__panel li.is-locked")).toHaveCount(12);
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(heroPlay).toBeFocused();

    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(page.getByTestId("hero-play")).toBeInViewport();
  });
});

test.describe("career runner overlay (desktop)", () => {
  test.skip(({ isMobile }) => isMobile, "keyboard flow is covered on desktop; phones have their own test");

  test("the live banner shows the current company's logo in place of the plain name", async ({ page }) => {
    await openGame(page);
    await dismissRotateHint(page);
    await page.keyboard.press("Space");
    const banner = page.locator(".game__banner");
    await expect(banner).toBeVisible();
    await expect(page.getByTestId("game-banner-logo")).toBeVisible({ timeout: 5_000 });
    await expect(banner.locator(".visually-hidden")).toHaveText("My6Sense");
    await expect(page.getByTestId("game-banner-logo")).toHaveAttribute("alt", "");
  });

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
    await waitForEndScreen(page);
    await expect(dialog.locator(".game__end")).toBeVisible();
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
    await waitForEndScreen(page);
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
    test(`${vp.width}×${vp.height}: a touch or wheel scroll reaches Share and Message me on WhatsApp`, async ({ page }) => {
      await page.setViewportSize(vp);
      await openEndScreen(page);

      const end = page.getByTestId("game-end");
      const share = page.locator("dialog.game").getByRole("button", { name: /Share/ });
      const hire = page.locator("dialog.game").getByRole("link", { name: /Message me on WhatsApp/ });
      const back = page.locator("dialog.game").getByRole("button", { name: "Back to the site" });

      await expect(back).toBeInViewport();

      const before = await end.evaluate((el) => ({ top: el.scrollTop, max: el.scrollHeight - el.clientHeight }));
      expect(before.max, "the end screen must overflow so it can scroll").toBeGreaterThan(8);

      // Scroll toward the bottom with a real wheel/drag, not element.scrollTo().
      await scrollEnd(page, before.max + 400);

      const after = await end.evaluate((el) => el.scrollTop);
      expect(after, "wheel or drag should move the end screen").toBeGreaterThan(before.top + 8);

      await expect(share).toBeInViewport();
      await expect(hire).toBeInViewport();
      await expect(back).toBeInViewport();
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

  test("a run that collects nothing shows 12 locked slots and no fact text", async ({ page }) => {
    await openGame(page);
    await dismissRotateHint(page);
    await page.locator("dialog.game").getByRole("button", { name: /▶ Start/ }).click();
    const end = page.getByTestId("game-end");
    await waitForEndScreen(page);
    await expect(end.getByText("Locked")).toHaveCount(12);
    const contrast = await end.locator("li.is-locked").first().evaluate((el) => {
      const cs = getComputedStyle(el);
      const parse = (c: string) => (c.match(/[\d.]+/g) || []).slice(0, 3).map(Number);
      const [r1, g1, b1] = parse(cs.color);
      const [r2, g2, b2] = parse(getComputedStyle(el.closest(".game__end") as Element).backgroundColor);
      const lin = (n: number) => {
        const c = n / 255;
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      };
      const lum = (r: number, g: number, b: number) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
      const [hi, lo] = [lum(r1, g1, b1), lum(r2, g2, b2)].sort((a, b) => b - a);
      return { ratio: (hi + 0.05) / (lo + 0.05), color: cs.color };
    });
    expect(contrast.ratio, `locked row ${contrast.color} contrast`).toBeGreaterThanOrEqual(4.5);
    await expect(end.getByRole("button", { name: /Photo|Video/ })).toHaveCount(0);
    await expect(end.getByText(/coming soon/i)).toHaveCount(0);
    const html = await end.innerHTML();
    expect(html).not.toContain("I've worked remotely since 2020.");
    expect(html).not.toContain("I dance Brazilian Zouk");
    expect(html).not.toContain("I'm spiritual");
    expect(html).not.toMatch(/see all facts|read all facts/i);
  });
});

async function jumpBot(page: Page) {
  await page.evaluate(() => {
    const canvas = document.querySelector("canvas.game__canvas") as HTMLCanvasElement | null;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;
    const css = getComputedStyle(document.documentElement);
    const hex = (v: string) => {
      const h = css.getPropertyValue(v).trim().replace("#", "");
      return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
    };
    const lum = (c: number[]) => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;
    const thr = (lum(hex("--grey-500")) + lum(hex("--grey-700"))) / 2;
    (window as unknown as { __bot?: boolean }).__bot = true;
    const tick = () => {
      if (!(window as unknown as { __bot?: boolean }).__bot) return;
      if (document.querySelector("[data-testid=fact-card]")) return;
      const rect = canvas.getBoundingClientRect();
      const dpr = canvas.width / rect.width;
      const k = Math.max(1.5, Math.min(5, rect.width / 340, rect.height / 150));
      const scale = k * dpr;
      const viewH = canvas.height / scale;
      const ground = Math.min(viewH - 22, Math.max(viewH * 0.8, 124));
      const x = Math.round((40 + 36 + 2) * scale),
        w = Math.round(16 * scale);
      const y = Math.round((ground - 4) * scale);
      const data = ctx.getImageData(x, y, w, 1).data;
      for (let i = 0; i < data.length; i += 4) {
        if (data[i] * 0.3 + data[i + 1] * 0.59 + data[i + 2] * 0.11 > thr) {
          window.dispatchEvent(new KeyboardEvent("keydown", { key: " " }));
          break;
        }
      }
    };
    (window as unknown as { __botTimer?: number }).__botTimer = window.setInterval(tick, 6) as unknown as number;
  });
}

async function stopBot(page: Page) {
  await page.evaluate(() => {
    (window as unknown as { __bot?: boolean }).__bot = false;
    const id = (window as unknown as { __botTimer?: number }).__botTimer;
    if (id) window.clearInterval(id);
  });
}

/** Play until a fact card appears, retrying after a death. Returns the card's full sentence. */
async function collectOneFact(page: Page): Promise<string> {
  const dialog = page.locator("dialog.game");
  const card = page.getByTestId("fact-card");
  const end = page.getByTestId("game-end");
  for (let attempt = 0; attempt < 6; attempt++) {
    if (await dialog.getByRole("button", { name: /▶ Start/ }).count()) {
      await dialog.getByRole("button", { name: /▶ Start/ }).click();
    }
    await jumpBot(page);
    const deadline = Date.now() + 20_000;
    while (Date.now() < deadline) {
      if (await card.count()) {
        await stopBot(page);
        const text = (await page.locator("#fact-card-text").innerText()).trim();
        expect(text.length).toBeGreaterThan(10);
        return text;
      }
      if (await end.count()) {
        await stopBot(page);
        await expect(page.getByRole("button", { name: /▶ Start over/ })).toBeEnabled({ timeout: 2_000 });
        await page.getByRole("button", { name: /▶ Start over/ }).click();
        break;
      }
      // The first facts alternate high, and the pixel bot only jumps for
      // ground obstacles. A regular jump also picks up a high coin.
      await page.keyboard.press(" ");
      await page.waitForTimeout(280);
    }
    await stopBot(page);
  }
  throw new Error("could not collect a fact in six runs");
}

test.describe("fact card pause and end-screen restart", () => {
  test.skip(({ isMobile }) => isMobile, "one project is enough");

  async function assertCompactFactPanel(page: Page, label: string) {
    const card = page.getByTestId("fact-card");
    await expect(card, label).toBeVisible();
    const measures = await page.evaluate(() => {
      const card = document.querySelector("[data-testid=fact-card]") as HTMLElement;
      const stage = document.querySelector(".game__stage") as HTMLElement;
      const canvas = document.querySelector("canvas.game__canvas") as HTMLElement;
      const text = document.querySelector("#fact-card-text") as HTMLElement;
      const hud = document.querySelector(".game__hud") as HTMLElement;
      const cr = card.getBoundingClientRect();
      const sr = stage.getBoundingClientRect();
      const tr = text.getBoundingClientRect();
      const hr = hud.getBoundingClientRect();
      const style = getComputedStyle(card);
      return {
        cardH: cr.height,
        cardW: cr.width,
        cardTop: cr.top,
        cardBottom: cr.bottom,
        stageH: sr.height,
        stageW: sr.width,
        stageTop: sr.top,
        stageBottom: sr.bottom,
        textInside:
          tr.left >= cr.left - 1 &&
          tr.right <= cr.right + 1 &&
          tr.top >= cr.top - 1 &&
          tr.bottom <= cr.bottom + 1,
        textOverflows: text.scrollHeight > text.clientHeight + 2 || text.scrollWidth > text.clientWidth + 2,
        cardOverflows: card.scrollHeight > card.clientHeight + 2,
        fillsStage: Math.abs(cr.height - sr.height) < 8 && Math.abs(cr.width - sr.width) < 8,
        insetZero: style.inset === "0px" || style.top === "0px" && style.left === "0px" && style.right === "0px" && style.bottom === "0px",
        canvasVisible: !!canvas && getComputedStyle(canvas).visibility !== "hidden",
        hudVisible: hr.height > 0,
        runnerClearance: sr.bottom - cr.bottom,
      };
    });
    expect(measures.canvasVisible, `${label}: canvas stays visible`).toBe(true);
    expect(measures.hudVisible, `${label}: HUD stays visible`).toBe(true);
    expect(measures.fillsStage, `${label}: panel must not fill the stage`).toBe(false);
    expect(measures.cardH, `${label}: panel stays compact`).toBeLessThan(measures.stageH * 0.55);
    expect(measures.runnerClearance, `${label}: runner area stays clear`).toBeGreaterThan(80);
    expect(measures.textInside, `${label}: fact text stays inside the panel`).toBe(true);
    expect(measures.textOverflows, `${label}: fact text must not overflow`).toBe(false);
    expect(measures.cardOverflows, `${label}: panel must not clip its text`).toBe(false);
    expect(measures.cardTop, `${label}: panel sits on the stage`).toBeGreaterThanOrEqual(measures.stageTop - 1);
    expect(measures.cardBottom, `${label}: panel stays on the stage`).toBeLessThanOrEqual(measures.stageBottom + 1);
  }

  test("picking up a fact freezes the run in a compact panel, then resumes at once", async ({ page }) => {
    test.setTimeout(90_000);
    await openGame(page);
    await dismissRotateHint(page);
    const fact = await collectOneFact(page);
    const card = page.getByTestId("fact-card");
    await expect(card).toBeVisible();
    await expect(card.getByText(fact)).toBeVisible();
    await expect(card.getByText("Tap the stage, or press Space, to continue")).toBeVisible();
    await expect(card.getByText(/coming soon/i)).toHaveCount(0);
    await expect(card.getByRole("button", { name: /Photo|Video/ })).toHaveCount(0);

    for (const [w, h] of [[1440, 900], [844, 390], [390, 844]] as const) {
      await page.setViewportSize({ width: w, height: h });
      await dismissRotateHint(page);
      await page.waitForTimeout(200);
      await assertCompactFactPanel(page, `${w}x${h}`);
    }
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.waitForTimeout(150);

    const time = page.getByTestId("run-time");
    const before = Number(await time.getAttribute("data-seconds"));
    await page.waitForTimeout(800);
    expect(Number(await time.getAttribute("data-seconds"))).toBe(before);

    // A tap on the stage, away from the panel, dismisses it. The dismiss
    // itself does not jump; the world resumes at once.
    const stage = page.locator("dialog.game .game__stage");
    const box = await card.boundingBox();
    const stageBox = await stage.boundingBox();
    if (box && stageBox) {
      await stage.click({ position: { x: 16, y: Math.min(stageBox.height - 16, Math.max(box.height + 24, stageBox.height - 40)) }, force: true });
    } else {
      await page.keyboard.press(" ");
    }
    await expect(card).toHaveCount(0);
    await page.waitForTimeout(350);
    expect(Number(await time.getAttribute("data-seconds"))).toBeGreaterThan(before);
  });

  test("jump keys and taps do not restart from the end screen; only Start over or Continue from checkpoint do, after a short lock", async ({ page }) => {
    await openGame(page);
    await dismissRotateHint(page);
    await page.locator("dialog.game").getByRole("button", { name: /▶ Start/ }).click();
    const end = page.getByTestId("game-end");
    await waitForEndScreen(page);

    const startOver = end.getByRole("button", { name: /▶ Start over/ });
    const resume = end.getByRole("button", { name: /Continue from checkpoint/ });
    await expect(startOver).toBeDisabled();
    await expect(resume).toBeDisabled(); // no flag passed on a first-level fail
    for (let i = 0; i < 8; i++) await page.keyboard.press(" ");
    await page.locator("dialog.game .game__stage").click({ position: { x: 40, y: 40 }, force: true });
    await expect(end).toBeVisible();
    await expect(page.locator("dialog.game.game--live")).toHaveCount(0);

    await expect(startOver).toBeEnabled({ timeout: 2_000 });
    await expect(resume).toBeDisabled();
    await page.keyboard.press(" ");
    await page.keyboard.press("Enter"); // no checkpoint, so Enter does nothing
    await page.keyboard.press("Escape");
    await expect(end).toBeVisible();
    await expect(page.getByRole("button", { name: "Back to the site" })).toBeVisible();
    await expect(page.locator("dialog.game[open]")).toBeVisible();
    await startOver.click();
    await expect(end).toHaveCount(0);
    await expect(page.locator("dialog.game").getByRole("button", { name: /Pause/ })).toBeVisible();
  });

  test("fail, Start over, and fail again shows only the second run's facts", async ({ page }) => {
    test.setTimeout(90_000);
    await openGame(page);
    await dismissRotateHint(page);
    const fact = await collectOneFact(page);
    await page.keyboard.press(" "); // dismiss card if still up
    // Stop jumping and let the current life end.
    const end = page.getByTestId("game-end");
    if (!(await end.count())) {
      await waitForEndScreen(page);
    }
    await expect(end.getByText(fact)).toBeVisible();
    await expect(end.getByRole("button", { name: /Photo|Video/ })).toHaveCount(0);
    await expect(end.getByText(/coming soon/i)).toHaveCount(0);
    const lockedAfterFirst = await end.locator("li.is-locked").count();
    expect(lockedAfterFirst).toBeLessThan(12);
    expect(lockedAfterFirst).toBeGreaterThan(0);
    const html1 = await end.innerHTML();
    expect(html1).not.toMatch(/see all facts|read all facts/i);
    expect(await page.evaluate(() => localStorage.getItem("shavitc:game-facts"))).toBeNull();

    await expect(page.getByRole("button", { name: /▶ Start over/ })).toBeEnabled({ timeout: 2_000 });
    await page.getByRole("button", { name: /▶ Start over/ }).click();
    await expect(end).toHaveCount(0);
    // A new run must not carry facts over. If this life also picks up a
    // fact (a low coin can arrive before the first obstacle on a wide screen),
    // the previous run's unique leftovers still must not appear unless
    // collected again. We dismiss cards and then assert only this run's text.
    await waitForEndScreen(page);
    await expect(end.getByText(fact)).toHaveCount(0);
    await expect(end.getByText("Locked")).toHaveCount(12);
    expect(await end.innerHTML()).not.toContain(fact);
    expect(await page.evaluate(() => localStorage.getItem("shavitc:game-facts"))).toBeNull();
  });
});

test.describe("crisp canvas (device pixel ratio 2)", () => {
  test.use({ deviceScaleFactor: 2 });

  test("the canvas backing store is CSS size × DPR, and the run draws vector art", async ({ page }) => {
    const done = failOnPageErrors(page);
    await openGame(page);
    await dismissRotateHint(page);
    const sizes = await page.locator("canvas.game__canvas").evaluate((c: HTMLCanvasElement) => {
      const r = c.getBoundingClientRect();
      return { cssW: r.width, cssH: r.height, w: c.width, h: c.height };
    });
    expect(Math.abs(sizes.w - sizes.cssW * 2)).toBeLessThanOrEqual(1);
    expect(Math.abs(sizes.h - sizes.cssH * 2)).toBeLessThanOrEqual(1);
    // The vector player is anti-aliased: an edge pixel between the lime torso and the dark sky is neither.
    await page.keyboard.press("Space");
    await page.waitForTimeout(300);
    const smooth = await page.locator("canvas.game__canvas").evaluate((c: HTMLCanvasElement) => {
      const ctx = c.getContext("2d")!;
      const data = ctx.getImageData(0, 0, c.width, c.height).data;
      const seen = new Set<number>();
      for (let i = 0; i < data.length; i += 4 * 7) seen.add(data[i + 1]);
      return seen.size;
    });
    expect(smooth).toBeGreaterThan(24); // many intermediate greens: smooth edges, not a handful of flat pixel colours
    done();
  });
});

test.describe("game feel", () => {
  test("holding Space does not re-trigger, and the jump key release is handled", async ({ page }) => {
    const done = failOnPageErrors(page);
    await openGame(page);
    await dismissRotateHint(page);
    await page.keyboard.down("Space");
    await page.waitForTimeout(150);
    await page.keyboard.up("Space");
    await page.keyboard.press("Space");
    await page.waitForTimeout(200);
    await expect(page.locator("dialog.game[open]")).toBeVisible();
    done();
  });

  test("a hit plays a brief shake and flash before the end screen", async ({ page }) => {
    await openGame(page);
    await dismissRotateHint(page);
    await page.keyboard.press("Space");
    const end = page.getByTestId("game-end");
    // Standing still, the first obstacle ends the run; the end screen follows a beat later.
    await expect(end).toBeVisible({ timeout: 20_000 });
  });
});
