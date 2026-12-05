import { expect, test } from "@playwright/test";

const ALL_FACTS = Array.from({ length: 12 }, (_, i) => `fact-${String(i + 1).padStart(2, "0")}`);
const NOTE = "Thank you for completing the game. Now you know some facts no one else does. You're welcome to reach out and say hi.";
const WA = "https://wa.me/972545801898?text=" + encodeURIComponent("Hey Shavit, I completed the game on your website, you are awesome!!!");

test.describe("Player 1 mode", () => {
  test.skip(({ isMobile }) => isMobile, "covered on desktop");

  test("the winners note is not in the first-load page", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("heading", { level: 1 }).waitFor();
    const html = await page.content();
    expect(html).not.toContain(NOTE);
    expect(html).not.toContain("Welcome back, Player 1");
    expect(html).not.toContain("wa.me/972545801898");
    await expect(page.locator(".winner")).toHaveCount(0);
  });

  test("collecting all 12 facts closes the overlay and turns on Player 1 mode", async ({ page }) => {
    await page.goto("/");
    await page.evaluate((ids) => localStorage.setItem("shavitc:game-facts", JSON.stringify(ids)), ALL_FACTS);
    await page.locator("#play").scrollIntoViewIfNeeded();
    await page.locator("#play").getByRole("button", { name: /Insert coin/ }).click();
    const dialog = page.locator("dialog.game[open]");
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: /▶ Start/ }).click();
    await expect(page.getByTestId("game-end")).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText("Entering Player 1 mode")).toBeVisible();
    await expect(dialog).toHaveCount(0, { timeout: 8_000 });

    const title = page.getByRole("heading", { level: 1 });
    await expect(title).toHaveText("Welcome back, Player 1");
    await expect(page.locator("html")).toHaveAttribute("data-winner", "on");
    const note = page.getByText(NOTE);
    await expect(note).toBeVisible();
    const wa = page.getByRole("link", { name: /Say hi on WhatsApp/ });
    await expect(wa).toHaveAttribute("href", WA);
    await expect(wa).toHaveAttribute("target", "_blank");
    await expect(wa).toHaveAttribute("rel", "noopener");
    await expect(page.getByRole("button", { name: /See all facts|Read all facts/ })).toHaveCount(0);
    await expect(page.locator("canvas.winner__card")).toBeVisible();

    await page.getByRole("button", { name: "Reset Player 1 mode" }).click();
    await expect(page.locator(".winner")).toHaveCount(0);
    await expect(page.locator("html")).not.toHaveAttribute("data-winner", "on");
    await expect(title).not.toHaveText("Welcome back, Player 1");
    expect(await page.evaluate(() => localStorage.getItem("shavitc:game-winner"))).toBeNull();
  });

  test("returning with a saved win shows Player 1 mode without playing again", async ({ page }) => {
    await page.goto("/");
    await page.evaluate(() =>
      localStorage.setItem(
        "shavitc:game-winner",
        JSON.stringify({ v: 1, time: 83, completedAt: "2026-12-05T15:00:00.000Z" }),
      ),
    );
    await page.reload({ waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Welcome back, Player 1");
    await expect(page.getByText("Thank you for completing the game")).toBeVisible();
  });
});
