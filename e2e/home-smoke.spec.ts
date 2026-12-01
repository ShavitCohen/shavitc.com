import { expect, test } from "@playwright/test";
import {
  HEADLINE,
  emptyStorageState,
  failOnHydrationErrors,
} from "./helpers";

test.use({ storageState: emptyStorageState });

test("renders the section landmarks", async ({ page }) => {
  const done = failOnHydrationErrors(page);
  await page.goto("/");

  await expect(page.getByRole("banner")).toBeVisible();
  await expect(page.getByRole("main")).toBeVisible();
  await expect(
    page.getByRole("heading", { level: 1, name: HEADLINE }),
  ).toBeVisible();
  await expect(page.getByText(HEADLINE)).toBeVisible();
  await expect(page.getByRole("region", { name: "About" })).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Selected work" }),
  ).toBeVisible();
  await expect(page.getByRole("region", { name: "Products" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Contact" })).toBeVisible();
  done();
});

test("with reduced motion, all content is visible", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");

  await expect(
    page.getByRole("heading", { level: 1, name: HEADLINE }),
  ).toBeVisible();
  await expect(page.getByText(HEADLINE)).toBeVisible();
  await expect(
    page.getByRole("link", { name: "hello@shavitc.com" }),
  ).toBeVisible();
  const details = page.locator("ol.branches .entry__detail .type-body");
  await expect(details).toHaveCount(12);
  for (const detail of await details.all()) {
    await expect(detail).toBeVisible();
  }
});

test("has a mailto:hello@shavitc.com link", async ({ page }) => {
  await page.goto("/");

  await expect(
    page.getByRole("link", { name: "hello@shavitc.com" }),
  ).toHaveAttribute("href", "mailto:hello@shavitc.com");
});

test("does not render a testimonials section", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("region", { name: /testimonial/i })).toHaveCount(
    0,
  );
  await expect(
    page.getByRole("heading", { name: /testimonial/i }),
  ).toHaveCount(0);
});
