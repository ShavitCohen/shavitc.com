import { expect, test } from "@playwright/test";
import { emptyStorageState, entryButtons } from "./helpers";

test.use({ storageState: emptyStorageState });

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
});

test("merging opens detail, increments the counter, and never decrements", async ({
  page,
}) => {
  test.skip(test.info().project.name === "mobile", "pointer click path on desktop");
  await page.goto("/");
  const buttons = await entryButtons(page);
  const first = buttons.nth(0);
  await first.scrollIntoViewIfNeeded();
  await expect(page.locator(".merge-counter")).toBeVisible();
  await first.click();
  await expect(page.locator(".merge-counter")).toContainText("1 of 12 merged");
  const firstEntry = page.locator("ol.branches .entry").nth(0);
  await expect(firstEntry).toHaveAttribute("data-state", "merged");
  await expect(firstEntry.locator(".entry__detail .type-body")).toBeVisible();
  await first.click();
  await expect(firstEntry).toHaveAttribute("data-open", "false");
  await expect(firstEntry.locator(".entry__detail .type-body")).toBeHidden();
  await expect(page.locator(".merge-counter")).toContainText("1 of 12 merged");
  await first.click();
  await expect(firstEntry.locator(".entry__detail .type-body")).toBeVisible();
});

test("keyboard J K and M work only inside the list", async ({ page }) => {
  test.skip(test.info().project.name === "mobile", "keyboard path on desktop");
  await page.goto("/");
  const buttons = await entryButtons(page);
  await buttons.nth(0).focus();
  await expect(page.getByText("J and K to move, M to merge")).toBeVisible();
  await page.keyboard.press("J");
  await expect(buttons.nth(1)).toBeFocused();
  await page.keyboard.press("M");
  await expect(page.locator(".merge-counter")).toContainText("1 of 12 merged");
  await expect(page.locator("ol.branches .entry").nth(1)).toHaveAttribute(
    "data-state",
    "merged",
  );

  await page.getByRole("link", { name: "Contact" }).first().focus();
  await page.keyboard.press("M");
  await expect(page.locator(".merge-counter")).toContainText("1 of 12 merged");
});

test("completing all twelve and reset persist across reload", async ({ page }) => {
  test.skip(test.info().project.name === "mobile", "long merge path on desktop");
  await page.goto("/");
  const buttons = await entryButtons(page);
  for (let index = 0; index < 12; index += 1) {
    await buttons.nth(index).scrollIntoViewIfNeeded();
    await buttons.nth(index).click();
  }
  await expect(page.locator(".merge-counter")).toContainText("All merged");
  await page.reload();
  await expect(page.locator("ol.branches .entry[data-state='merged']")).toHaveCount(
    12,
  );
  await page.getByRole("button", { name: "Reset merges" }).click();
  await expect(page.locator(".merge-counter")).toContainText("0 of 12 merged");
  await expect(page.locator("ol.branches .entry[data-state='merged']")).toHaveCount(
    0,
  );
});

test("the counter jumps to the next unmerged entry", async ({ page }) => {
  test.skip(test.info().project.name === "mobile", "counter jump on desktop");
  await page.goto("/");
  const buttons = await entryButtons(page);
  await buttons.nth(0).scrollIntoViewIfNeeded();
  await buttons.nth(0).click();
  await page.getByRole("button", { name: "1 of 12 merged" }).click();
  await expect(buttons.nth(1)).toBeFocused();
});

test("fast activation of an unrevealed entry still merges", async ({ page }) => {
  test.skip(test.info().project.name !== "chromium", "desktop scroll-ahead");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const last = (await entryButtons(page)).nth(11);
  await last.scrollIntoViewIfNeeded();
  await last.click();
  await expect(page.locator("ol.branches .entry").nth(11)).toHaveAttribute(
    "data-state",
    "merged",
  );
});

test("tap to merge works at 375", async ({ page }) => {
  test.skip(test.info().project.name !== "mobile", "touch merge at 375");
  await page.goto("/");
  const first = (await entryButtons(page)).nth(0);
  await first.scrollIntoViewIfNeeded();
  await expect(page.getByText("Tap to merge")).toBeVisible();
  await first.tap();
  await expect(page.locator(".merge-counter")).toContainText("1 of 12 merged");
  await expect(page.locator("ol.branches .entry").nth(0)).toHaveAttribute(
    "data-state",
    "merged",
  );
});

test("merging one entry does not reset another entry's animation state", async ({
  page,
}) => {
  test.skip(test.info().project.name !== "chromium", "desktop motion path");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const entries = page.locator("ol.branches .entry");
  await entries.nth(0).scrollIntoViewIfNeeded();
  await entries.nth(1).scrollIntoViewIfNeeded();
  await expect(entries.nth(0)).toHaveAttribute("data-state", "ready", {
    timeout: 4000,
  });
  await expect(entries.nth(1)).toHaveAttribute("data-state", "ready", {
    timeout: 4000,
  });
  const secondClass = await entries.nth(1).getAttribute("class");
  await (await entryButtons(page)).nth(0).click();
  await expect(entries.nth(0)).toHaveAttribute("data-state", "merged", {
    timeout: 2000,
  });
  await expect(entries.nth(1)).toHaveAttribute("data-state", "ready");
  await expect(entries.nth(1)).not.toHaveAttribute("data-state", "idle");
  await expect(entries.nth(1)).not.toHaveAttribute("data-state", "forking");
  expect(await entries.nth(1).getAttribute("class")).toBe(secondClass);
  await page.waitForTimeout(450);
  await expect(entries.nth(1)).toHaveAttribute("data-state", "ready");
  await expect(entries.nth(1)).not.toHaveAttribute("data-state", "forking");
  expect(await entries.nth(1).getAttribute("class")).toBe(secondClass);
  await page.waitForTimeout(450);
  await expect(entries.nth(1)).toHaveAttribute("data-state", "ready");
  expect(await entries.nth(1).getAttribute("class")).toBe(secondClass);
});
