import { expect, test } from "@playwright/test";
import { HEADLINE } from "./helpers";

test.describe("no JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("the whole page is readable in its static layout", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1, name: HEADLINE })).toBeVisible();
    const details = page.locator("ol.levels__track .level__detail");
    await expect(details).toHaveCount(12);
    for (const detail of await details.all()) await expect(detail).toBeVisible();
    await expect(page.locator("ol.mergeline__track > li")).toHaveCount(6);
    await expect(page.getByRole("link", { name: "Message me on WhatsApp" })).toHaveAttribute(
      "href",
      "https://wa.me/972545801898?text=Hi%20Shavit%2C%20I%20found%20you%20on%20shavitc.com",
    );
    await expect(page.getByRole("link", { name: "hello@shavitc.com" })).toHaveAttribute("href", "mailto:hello@shavitc.com");
  });
});

test("a blocked JS chunk leaves the static layout in place", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === "mobile", "desktop failed-hydration path");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.route("**/_next/static/**/*.js", (route) => route.abort());
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1500);
  await expect(page.locator("section.levels")).not.toHaveClass(/is-scene/);
  const details = page.locator("ol.levels__track .level__detail");
  for (const detail of await details.all()) await expect(detail).toBeVisible();
});
