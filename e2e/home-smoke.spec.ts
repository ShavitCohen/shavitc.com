import { expect, test } from "@playwright/test";
import { HEADLINE, failOnPageErrors, levelItems, scrollThrough } from "./helpers";

test("renders the landmarks and section regions", async ({ page }) => {
  const done = failOnPageErrors(page);
  await page.goto("/");
  await expect(page.getByRole("banner")).toBeVisible();
  await expect(page.getByRole("main")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1, name: HEADLINE })).toBeVisible();
  for (const name of ["About", "Career", "Orbit Ticket", "Team Agent Skills", "Contact"]) {
    await expect(page.getByRole("region", { name, exact: true })).toBeAttached();
  }
  await expect(page.getByRole("img", { name: "Portrait of Shavit Cohen" })).toBeVisible();
  done();
});

test("motion on: scenes start, the levels and merge line pin, and the XP bar fills", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const done = failOnPageErrors(page);
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-scenes", "on");
  await expect(page.locator("section.levels")).toHaveClass(/is-scene/);
  await expect(page.locator("section.mergeline")).toHaveClass(/is-scene/);
  await scrollThrough(page);
  await page.waitForTimeout(800);
  const xp = await page.locator("[data-hud-xp]").evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).a);
  expect(xp).toBeGreaterThan(0.9);
  await expect(page.locator("[data-ml-token]")).toHaveClass(/is-merged/);
  done();
});

test("reduced motion: no scenes, every level and station is visible", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "");
  await expect(page.locator("html")).not.toHaveAttribute("data-scenes", "on");
  await expect(page.locator("section.levels")).not.toHaveClass(/is-scene/);
  const details = page.locator("ol.levels__track .level__detail");
  await expect(details).toHaveCount(12);
  for (const detail of await details.all()) await expect(detail).toBeVisible();
  await expect(levelItems(page)).toHaveCount(12);
  const stations = page.locator("ol.mergeline__track > li");
  await expect(stations).toHaveCount(6);
  for (const station of await stations.all()) await expect(station).toBeVisible();
  await expect(page.getByRole("link", { name: "Message me on WhatsApp" })).toBeVisible();
  await expect(page.getByRole("link", { name: "hello@shavitc.com" })).toBeVisible();
});

test("has a mailto:hello@shavitc.com link", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: "hello@shavitc.com" })).toHaveAttribute(
    "href",
    "mailto:hello@shavitc.com",
  );
});

test("the primary contact action is WhatsApp", async ({ page }) => {
  await page.goto("/");
  const link = page.getByRole("region", { name: "Contact" }).getByRole("link", { name: "Message me on WhatsApp" });
  await expect(link).toHaveAttribute(
    "href",
    "https://wa.me/972545801898?text=Hi%20Shavit%2C%20I%20found%20you%20on%20shavitc.com",
  );
  await expect(link).toHaveAttribute("target", "_blank");
  await expect(link).toHaveAttribute("rel", /noopener/);
});

test("does not render a testimonials section", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("region", { name: /testimonial/i })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: /testimonial/i })).toHaveCount(0);
});

const ridgeTransform = (page: import("@playwright/test").Page) =>
  page.locator("[data-layer='ridge-1']").evaluate((el) => getComputedStyle(el).transform);

test("parallax runs: hero layers move at different speeds as you scroll", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-scenes", "on");
  const y = (name: string) =>
    page.locator(`[data-layer='${name}']`).evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).f);
  await page.evaluate(() => window.scrollTo(0, 500));
  await page.waitForTimeout(1200);
  const [sun, name, far, near] = [await y("sun"), await y("name"), await y("ridge-1"), await y("ridge-3")];
  expect(sun).toBeGreaterThan(name);
  expect(name).toBeGreaterThan(far);
  expect(far).toBeGreaterThan(near);
  expect(near).toBeGreaterThan(20);
});

test("ambient motion: the hills keep moving without scrolling", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-scenes", "on");
  const first = await ridgeTransform(page);
  await page.waitForTimeout(1500);
  expect(await ridgeTransform(page)).not.toBe(first);
});

test("a stray page error does not switch the motion off", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addInitScript(() => setTimeout(() => { throw new Error("third-party script error"); }, 30));
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-scenes", "on");
});

test("the Motion button turns the parallax on for a reduced-motion visitor, and off again", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator("html")).not.toHaveAttribute("data-scenes", "on");
  const toggle = page.locator("footer .motion-toggle");
  await toggle.scrollIntoViewIfNeeded();
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await toggle.click();
  await expect(page.locator("html")).toHaveAttribute("data-scenes", "on");
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await toggle.click();
  await expect(page.locator("html")).not.toHaveAttribute("data-scenes", "on");
  await expect(page.locator("section.levels")).not.toHaveClass(/is-scene/);
});
