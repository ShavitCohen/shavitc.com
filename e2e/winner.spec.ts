import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { failOnPageErrors } from "./helpers";

const NOTE = "Thank you for completing the game. Now you know some facts no one else does. You're welcome to reach out and say hi.";
const WA = "https://wa.me/972545801898?text=" + encodeURIComponent("Hey Shavit, I completed the game on your website, you are awesome!!!");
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
  const deadline = Date.now() + 90_000;
  let nextJump = 0;
  while (Date.now() < deadline && (await dialog.count()) > 0) {
    if (await card.isVisible().catch(() => false)) {
      await card.click().catch(() => {});
      await page.waitForTimeout(80);
      continue;
    }
    if (Date.now() >= nextJump) {
      await page.keyboard.press("Space").catch(() => {});
      nextJump = Date.now() + 700;
    }
    await page.waitForTimeout(40);
  }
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
    await expect(page.getByTestId("game-end")).toBeVisible({ timeout: 20_000 });
    await page.waitForTimeout(2200);
    await expect(page.locator("dialog.game[open]")).toBeVisible();
    await expect(page.locator("html")).not.toHaveAttribute("data-winner", "on");
    expect(await page.evaluate(() => localStorage.getItem("shavitc:game-winner"))).toBeNull();
  });

  test("collecting all 12 facts in one run closes the overlay and turns on Player 1 mode, then it can be reset", async ({ page }) => {
    test.setTimeout(150_000);
    const done = failOnPageErrors(page);
    const patched = await patchGameForBot(page);
    await page.goto("/");
    await page.locator("#play").scrollIntoViewIfNeeded();
    await page.locator("#play").getByRole("button", { name: /Insert coin/ }).click();
    await expect(page.locator("dialog.game[open]")).toBeVisible();
    await playToWin(page);
    expect(patched()).toBeGreaterThan(0);
    await expect(page.locator("dialog.game")).toHaveCount(0);

    const title = page.getByRole("heading", { level: 1 });
    await expect(title).toHaveText("Welcome back, Player 1");
    await expect(page.locator("html")).toHaveAttribute("data-winner", "on");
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
    done();
  });

  test("returning with a saved win shows Player 1 mode without playing again, and passes axe", async ({ page }) => {
    await page.goto("/");
    await page.evaluate((s) => localStorage.setItem("shavitc:game-winner", JSON.stringify(s)), SAVED);
    await page.reload({ waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Welcome back, Player 1");
    await expect(page.getByText("Thank you for completing the game")).toBeVisible();
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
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
