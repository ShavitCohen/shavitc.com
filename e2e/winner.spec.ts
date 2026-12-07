import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { failOnPageErrors } from "./helpers";

const NOTE = "Thank you for completing the game. Now you know some facts no one else does. You're welcome to reach out and say hi.";
const WA = "https://wa.me/972545801898?text=" + encodeURIComponent("Hey Shavit, I completed the game on your website, you are awesome!!!");
const SITE_WA = "https://wa.me/972545801898?text=" + encodeURIComponent("Hi Shavit, I found you on shavitc.com");
const SAVED = { v: 1, time: 83, completedAt: "2026-12-05T15:00:00.000Z" };

/**
 * TEST-ONLY seam: patches the lazily loaded game chunk in this browser (not in the shipped
 * code) so a bot can win quickly: obstacles never spawn and each level is 150 px long. The
 * game logic that decides a win (all 12 facts, one run) is the real one.
 */
async function patchGameForBot(page: Page) {
  let patched = 0;
  await page.route("**/_next/static/chunks/*.js", async (route) => {
    const response = await route.fetch();
    let body = await response.text();
    if (body.includes("nextSpawnIn:260")) {
      body = body.replace("nextSpawnIn:260", "nextSpawnIn:1e12").replace(/levelLength:(\w)=800/, "levelLength:$1=150");
      patched++;
    }
    await route.fulfill({ response, body });
  });
  return () => patched;
}

async function playToWin(page: Page) {
  const dialog = page.locator("dialog.game[open]");
  const card = page.getByTestId("fact-card");
  const end = page.getByTestId("game-end");
  const deadline = Date.now() + 90_000;
  let nextJump = 0;
  let sawTwelfth = false;
  while (Date.now() < deadline && (await dialog.count()) > 0) {
    if (await end.isVisible().catch(() => false)) return sawTwelfth;
    if (await card.isVisible().catch(() => false)) {
      const kicker = (await card.locator(".game__fact-card-kicker").innerText().catch(() => "")).replace(/\s+/g, " ");
      if (/12\s*\/\s*12/.test(kicker)) sawTwelfth = true;
      await page.keyboard.press(" ").catch(() => {});
      await page.waitForTimeout(80);
      continue;
    }
    if (Date.now() >= nextJump) {
      await page.keyboard.press("Space").catch(() => {});
      nextJump = Date.now() + 700;
    }
    await page.waitForTimeout(40);
  }
  return sawTwelfth;
}

test.describe("Player 1 mode", () => {
  test.skip(({ isMobile }) => isMobile, "covered on desktop");

  test("the winners copy is not in the first-load page", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("heading", { level: 1 }).waitFor();
    const html = await page.content();
    expect(html).not.toContain(NOTE);
    expect(html).not.toContain("Welcome back, Player 1");
    expect(html).not.toContain("completed%20the%20game");
    await expect(page.locator(".winner")).toHaveCount(0);
  });

  test("a run that ends early does not turn on Player 1 mode", async ({ page }) => {
    await page.goto("/");
    await page.locator("#play").getByRole("button", { name: /Insert coin/ }).click();
    await expect(page.locator("dialog.game[open]")).toBeVisible();
    await page.keyboard.press("Space");
    const end = page.getByTestId("game-end");
    await expect(end).toBeVisible({ timeout: 20_000 });
    await expect(end.getByRole("link", { name: /Message me on WhatsApp/ })).toHaveAttribute("href", SITE_WA);
    const shareWa = end.getByRole("link", { name: "WhatsApp", exact: true });
    if (await shareWa.count()) {
      await expect(shareWa).toHaveAttribute("href", /wa\.me\/\?text=/);
      await expect(shareWa).not.toHaveAttribute("href", /completed%20the%20game/);
    }
    await page.waitForTimeout(2200);
    await expect(page.locator("dialog.game[open]")).toBeVisible();
    await expect(page.locator("html")).not.toHaveAttribute("data-winner", "on");
    expect(await page.evaluate(() => localStorage.getItem("shavitc:game-winner"))).toBeNull();
  });

  test("a returning winner who crashes mid-run still gets the site WhatsApp prefill on the end screen", async ({ page }) => {
    await page.addInitScript((s) => {
      localStorage.setItem("shavitc:game-winner", JSON.stringify(s));
    }, SAVED);
    await page.goto("/");
    await expect(page.getByRole("link", { name: "Message me on WhatsApp", exact: true })).toHaveAttribute("href", SITE_WA);
    await expect(page.locator("header").getByRole("link", { name: "Message Shavit on WhatsApp" })).toHaveAttribute("href", SITE_WA);
    await expect(page.getByRole("link", { name: /Say hi on WhatsApp/ })).toHaveAttribute("href", WA);
    await page.locator("#play").getByRole("button", { name: /Play again/ }).click();
    const dialog = page.locator("dialog.game[open]");
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: /▶ Play again/ }).click();
    await dialog.getByRole("button", { name: /Pause/ }).click();
    await expect(dialog.getByRole("link", { name: /WhatsApp/ })).toHaveCount(0);
    await expect(dialog).not.toContainText("I completed the game");
    await dialog.locator(".game__panel").getByRole("button", { name: "▶ Resume" }).click();
    await page.keyboard.press("Space");
    const end = page.getByTestId("game-end");
    await expect(end).toBeVisible({ timeout: 20_000 });
    await expect(end.getByText(/Game over/)).toBeVisible();
    await expect(end.getByRole("link", { name: /Message me on WhatsApp/ })).toHaveAttribute("href", SITE_WA);
    const shareWa = end.getByRole("link", { name: "WhatsApp", exact: true });
    if (await shareWa.count()) {
      await expect(shareWa).not.toHaveAttribute("href", /completed%20the%20game/);
    }
  });

  test("a URL param cannot switch the WhatsApp prefill to the completed greeting", async ({ page }) => {
    await page.goto("/?game=1&completed=1&winner=1&ref=game");
    await expect(page.getByRole("link", { name: "Message me on WhatsApp", exact: true })).toHaveAttribute("href", SITE_WA);
    await expect(page.locator("header").getByRole("link", { name: "Message Shavit on WhatsApp" })).toHaveAttribute("href", SITE_WA);
    const html = await page.content();
    expect(html).not.toContain("completed%20the%20game");
    await expect(page.getByRole("link", { name: /Say hi on WhatsApp/ })).toHaveCount(0);
  });


  test("collecting all 12 facts shows the last fact panel, then a win screen that only leaves via Back to the site", async ({ page }) => {
    test.setTimeout(150_000);
    const done = failOnPageErrors(page);
    const patched = await patchGameForBot(page);
    await page.goto("/");
    await page.locator("#play").scrollIntoViewIfNeeded();
    await page.locator("#play").getByRole("button", { name: /Insert coin/ }).click();
    await expect(page.locator("dialog.game[open]")).toBeVisible();
    const sawTwelfth = await playToWin(page);
    expect(patched()).toBeGreaterThan(0);
    expect(sawTwelfth, "the 12th fact must be shown in the compact panel before the win screen").toBe(true);

    const end = page.getByTestId("game-end");
    await expect(end).toBeVisible({ timeout: 10_000 });
    await expect(end.getByText(/Run complete/)).toBeVisible();
    await expect(end.getByText("You collected all 12 facts.")).toBeVisible();
    const back = page.getByRole("button", { name: "Back to the site" });
    await expect(back).toBeVisible();
    await expect(page.getByRole("button", { name: "Close game" })).toHaveCount(0);
    await expect(end.getByRole("button", { name: /▶ Play again/ })).toBeVisible();
    await expect(end.getByRole("button", { name: /Start over/ })).toHaveCount(0);
    await expect(end.getByRole("button", { name: /Continue from checkpoint/ })).toHaveCount(0);
    await expect(end.getByRole("link", { name: /Message me on WhatsApp/ })).toHaveAttribute("href", WA);
    const winShareWa = end.getByRole("link", { name: "WhatsApp", exact: true });
    if (await winShareWa.count()) {
      await expect(winShareWa).toHaveAttribute("href", /completed%20the%20game/);
    }

    // A tap or key must not dismiss the win screen (the same gesture that
    // closed the last fact panel, or a leftover press, cannot skip the reveal).
    await end.click({ position: { x: 24, y: 24 }, force: true });
    await page.keyboard.press(" ");
    await page.keyboard.press("Escape");
    await page.keyboard.press("Enter");
    await expect(page.locator("dialog.game[open]")).toBeVisible();
    await expect(end).toBeVisible();

    await expect(back).toBeEnabled({ timeout: 2_000 });
    await back.click();
    await expect(page.locator("dialog.game")).toHaveCount(0);

    const title = page.getByRole("heading", { level: 1 });
    await expect(title).toHaveText("Welcome back, Player 1");
    await expect(page.locator("html")).toHaveAttribute("data-winner", "on");
    await expect(page.getByTestId("hero-play-complete")).toBeVisible();
    await expect(page.getByTestId("hero-play-complete")).toHaveText(/12\/12 · Completed/);
    await expect(page.getByTestId("play-complete")).toBeVisible();
    await expect(page.getByTestId("play-complete")).toHaveText(/12\/12 · Completed/);
    await expect(page.getByTestId("facts-panel")).not.toBeVisible();
    await expect(page.locator(".hero__play-progress")).not.toBeVisible();
    await expect(page.getByRole("button", { name: /See all facts|Read all facts/ })).toHaveCount(0);
    await expect(page.getByText(NOTE)).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: "All 12 facts collected" })).toBeFocused({ timeout: 4_000 });
    const wa = page.getByRole("link", { name: /Say hi on WhatsApp/ });
    await expect(wa).toHaveAttribute("href", WA);
    await expect(wa).toHaveAttribute("target", "_blank");
    await expect(wa).toHaveAttribute("rel", "noopener");
    await expect(page.getByRole("button", { name: /See all facts|Read all facts/ })).toHaveCount(0);
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("shavitc:game-winner") ?? "null"));
    expect(saved).toMatchObject({ v: 1 });
    expect(saved.time).toBeGreaterThan(1);

    // Name on the share card is optional, saved, and download gives a PNG.
    const card = page.locator("canvas.winner__card");
    await expect(card).toBeVisible();
    await expect(card).toHaveAttribute("aria-label", /Player 1, \d\d:\d\d, I know Shavit better than LinkedIn does/);
    await page.getByLabel("Your name (optional)").fill("Ada");
    await page.getByLabel("Your name (optional)").blur();
    await expect(card).toHaveAttribute("aria-label", /Ada, \d\d:\d\d/);
    expect(JSON.parse((await page.evaluate(() => localStorage.getItem("shavitc:game-winner"))) ?? "{}").name).toBe("Ada");
    const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download" }).click()]);
    expect(download.suggestedFilename()).toBe("player-1-shavitc.png");

    // It persists across a reload, and Reset puts the page back.
    await page.reload({ waitUntil: "networkidle" });
    await expect(title).toHaveText("Welcome back, Player 1");
    await page.getByRole("button", { name: "Reset Player 1 mode" }).click();
    await expect(page.locator(".winner")).toHaveCount(0);
    await expect(page.locator("html")).not.toHaveAttribute("data-winner", "on");
    await expect(title).not.toHaveText("Welcome back, Player 1");
    expect(await page.evaluate(() => localStorage.getItem("shavitc:game-winner"))).toBeNull();
    await expect(page.getByTestId("facts-panel")).toBeVisible();
    await expect(page.getByText("Your facts · 00 of 12")).toBeVisible();
    await expect(page.locator(".hero__play-progress")).toBeVisible();
    await expect(page.getByTestId("play-complete")).not.toBeVisible();
    done();
  });

  test("a returning winner sees a completed badge instead of the locked 0/12 list, with no first-paint flash", async ({ page }) => {
    await page.addInitScript((s) => {
      localStorage.setItem("shavitc:game-winner", JSON.stringify(s));
    }, SAVED);
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-winner", "on");
    await expect(page.locator("html")).toHaveAttribute("data-winner-time", "01:23");
    const progressDisplay = await page.locator(".hero__play-progress").evaluate((el) => getComputedStyle(el).display);
    const factsDisplay = await page.locator(".play__facts").evaluate((el) => getComputedStyle(el).display);
    expect(progressDisplay).toBe("none");
    expect(factsDisplay).toBe("none");
    await expect(page.getByTestId("hero-play-complete")).toBeVisible();
    await expect(page.getByTestId("hero-play-complete")).toHaveText(/12\/12 · Completed/);
    await expect(page.getByTestId("play-complete")).toBeVisible();
    await expect(page.getByTestId("play-complete")).toHaveText(/12\/12 · Completed/);
    const before = (sel: string) =>
      page.locator(sel).evaluate((el) => getComputedStyle(el, "::before").content);
    expect(await before('[data-testid="hero-play-complete"] .play-complete__time')).toBe(JSON.stringify(" · 01:23"));
    expect(await before('[data-testid="play-complete"] .play-complete__time')).toBe(JSON.stringify(" · 01:23"));
    await expect(page.getByTestId("facts-panel")).not.toBeVisible();
    await expect(page.getByText("00/12 facts")).not.toBeVisible();
    await expect(page.getByText("Your facts · 00 of 12")).not.toBeVisible();
    await expect(page.getByRole("button", { name: /See all facts|Read all facts/ })).toHaveCount(0);
    await expect(page.getByTestId("hero-play")).toHaveText(/Play again/);
    await expect(page.locator("#play").getByRole("button", { name: /Play again/ })).toBeVisible();
  });

  test("Play again starts a fresh run from Level 01 and keeps Player 1 mode", async ({ page }) => {
    await page.goto("/");
    await page.evaluate((s) => localStorage.setItem("shavitc:game-winner", JSON.stringify(s)), SAVED);
    await page.reload({ waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Welcome back, Player 1");
    await expect(page.getByTestId("hero-play")).toHaveText(/Play again/);
    const playBtn = page.locator("#play").getByRole("button", { name: /Play again/ });
    await playBtn.click();
    const dialog = page.locator("dialog.game[open]");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("button", { name: /▶ Play again/ })).toBeVisible();
    await expect(dialog.getByTestId("title-play-complete")).toBeVisible();
    await expect(dialog.getByTestId("title-play-complete")).toHaveText("12/12 · Completed · 01:23");
    await expect(dialog.locator(".game__panel li.is-locked")).toHaveCount(0);
    await expect(dialog.getByRole("button", { name: /See all facts|Read all facts/ })).toHaveCount(0);
    await dialog.getByRole("button", { name: /▶ Play again/ }).click();
    await expect(dialog.getByRole("button", { name: /Pause/ })).toBeVisible();
    await expect(dialog.locator(".game__facts")).toHaveText(/Facts 00\/12/);
    expect(await page.evaluate(() => localStorage.getItem("shavitc:game-winner"))).toContain('"v":1');
    await expect(page.locator("html")).toHaveAttribute("data-winner", "on");
    await dialog.getByRole("button", { name: /Pause/ }).click();
    await dialog.getByRole("button", { name: "Exit" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Welcome back, Player 1");
    await expect(page.getByRole("button", { name: "Reset Player 1 mode" })).toBeVisible();
  });

  test("returning with a saved win shows Player 1 mode without playing again, and passes axe", async ({ page }) => {
    await page.goto("/");
    await page.evaluate((s) => localStorage.setItem("shavitc:game-winner", JSON.stringify(s)), SAVED);
    await page.reload({ waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Welcome back, Player 1");
    await expect(page.getByText("Thank you for completing the game")).toBeVisible();
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);

    // Share always includes the site URL. With no system share sheet, it copies and confirms.
    await page.evaluate(() => {
      Object.defineProperty(navigator, "share", { configurable: true, value: undefined });
      Object.defineProperty(navigator, "canShare", { configurable: true, value: undefined });
      // @ts-expect-error test hook
      window.__copied = "";
      navigator.clipboard.writeText = async (value: string) => {
        // @ts-expect-error test hook
        window.__copied = value;
      };
    });
    await page.locator(".winner__share").getByRole("button", { name: "Share" }).click();
    await expect(page.getByTestId("share-copied")).toHaveText("Link copied");
    const copied = await page.evaluate(() => (window as unknown as { __copied: string }).__copied);
    expect(copied).toContain("https://www.shavitc.com/?ref=game");
    expect(copied).toContain("I completed the game on Shavit Cohen's site");
    const x = page.locator(".winner__share").getByRole("link", { name: "X" });
    const wa = page.locator(".winner__share").getByRole("link", { name: "WhatsApp" });
    const li = page.locator(".winner__share").getByRole("link", { name: "LinkedIn" });
    await expect(x).toHaveAttribute("href", /x\.com\/intent\/tweet/);
    await expect(x).toHaveAttribute("href", /ref%3Dgame/);
    await expect(wa).toHaveAttribute("href", /wa\.me\/\?text=/);
    await expect(wa).toHaveAttribute("href", /www\.shavitc\.com/);
    await expect(li).toHaveAttribute("href", /linkedin\.com\/sharing\/share-offsite/);
    await expect(li).toHaveAttribute("href", /ref%3Dgame/);
    await expect(li).not.toHaveAttribute("href", /linkedin\.com\/in\//);
  });

  test("the pinned Career section still slides sideways with the winners band above it", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/");
    await page.evaluate((s) => localStorage.setItem("shavitc:game-winner", JSON.stringify(s)), SAVED);
    await page.reload({ waitUntil: "networkidle" });
    await expect(page.locator(".winner")).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("data-scenes", "on");
    await page.waitForTimeout(700); // the debounced re-measure after the band appears
    const trackX = () => page.locator("ol.levels__track").evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m41);
    const top = await page.locator("section.levels").evaluate((el) => el.getBoundingClientRect().top + scrollY);
    await page.evaluate((y) => window.scrollTo(0, y), top);
    await page.waitForTimeout(900);
    const start = await trackX();
    await page.evaluate(() => window.scrollBy(0, 1200));
    await page.waitForTimeout(1200);
    expect(await trackX()).toBeLessThan(start - 200);
  });

  test("a corrupted saved win is ignored", async ({ page }) => {
    await page.goto("/");
    await page.evaluate(() => localStorage.setItem("shavitc:game-winner", "{not json"));
    await page.reload({ waitUntil: "networkidle" });
    await expect(page.locator(".winner")).toHaveCount(0);
  });
});
