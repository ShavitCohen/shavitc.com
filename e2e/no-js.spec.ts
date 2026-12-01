import { expect, test } from "@playwright/test";
import { emailUnderlineTransform, HEADLINE, isIdentityTransform } from "./helpers";

test.describe("no JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("all entry details and the email are visible", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === "mobile", "desktop no-JS path");
    await page.goto("/");
    await expect(
      page.getByRole("heading", { level: 1, name: HEADLINE }),
    ).toBeVisible();
    const details = page.locator("ol.branches .entry__detail .type-body");
    await expect(details).toHaveCount(12);
    for (const detail of await details.all()) {
      await expect(detail).toBeVisible();
    }
    await expect(
      page.getByRole("link", { name: "hello@shavitc.com" }),
    ).toHaveAttribute("href", "mailto:hello@shavitc.com");
    await expect(page.getByRole("region", { name: /testimonial/i })).toHaveCount(
      0,
    );
    const transform = await emailUnderlineTransform(page);
    expect(isIdentityTransform(transform), transform).toBe(true);
    await expect(page.locator(".merge-hint").first()).toBeHidden();
    const ring = page.locator("ol.branches .entry .merge-node__ring").first();
    const stroke = await ring.evaluate((el) => getComputedStyle(el).stroke);
    expect(stroke).toMatch(/rgb\(169,\s*194,\s*179\)/);
  });
});

test("a blocked JS chunk falls back to expanded details", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === "mobile", "desktop failed-hydration path");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.route("**/_next/static/**/*.js", (route) => route.abort());
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(3500);
  const details = page.locator("ol.branches .entry__detail .type-body");
  await expect(details).toHaveCount(12);
  for (const detail of await details.all()) {
    await expect(detail).toBeVisible();
  }
  await expect(page.locator(".merge-hint").first()).toBeHidden();
  const ring = page.locator("ol.branches .entry .merge-node__ring").first();
  const stroke = await ring.evaluate((el) => getComputedStyle(el).stroke);
  expect(stroke).toMatch(/rgb\(169,\s*194,\s*179\)/);
});
