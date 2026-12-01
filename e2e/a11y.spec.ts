import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { emptyStorageState, entryButtons, failOnHydrationErrors } from "./helpers";

test.use({ storageState: emptyStorageState });

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
});

test("has a 2px cobalt focus ring and 44px targets", async ({ page }) => {
  test.skip(test.info().project.name === "mobile", "focus ring on desktop");
  await page.goto("/");
  await page.locator("body").click({ position: { x: 5, y: 5 } });
  await page.keyboard.press("Tab");
  const contact = page.getByRole("link", { name: "Contact" }).first();
  await expect(contact).toBeFocused();
  const outline = await contact.evaluate((el) => {
    const style = getComputedStyle(el);
    return { width: style.outlineWidth, color: style.outlineColor, offset: style.outlineOffset };
  });
  expect(outline.width).toBe("2px");
  expect(outline.offset).toBe("3px");
  expect(outline.color).toMatch(/rgb\(35,\s*64,\s*200\)/);

  const targets = [
    contact,
    page.getByRole("link", { name: "hello@shavitc.com" }),
    (await entryButtons(page)).nth(0),
    page.locator(".merge-counter"),
  ];
  // show counter
  await (await entryButtons(page)).nth(0).scrollIntoViewIfNeeded();
  await expect(page.locator(".merge-counter")).toBeVisible();
  for (const target of targets) {
    const box = await target.boundingBox();
    expect(box, "target should be measurable").toBeTruthy();
    if (!box) continue;
    expect(Math.min(box.width, box.height) >= 44 || box.height >= 44).toBeTruthy();
  }
});

test("entry headers stay h3 buttons with merged state in the name", async ({
  page,
}) => {
  await page.goto("/");
  const button = (await entryButtons(page)).nth(0);
  await expect(button).toHaveAttribute("aria-expanded", "true");
  await expect(button).toContainText("ready to merge");
  await expect(button.locator("xpath=ancestor::h3")).toHaveCount(1);
  await button.scrollIntoViewIfNeeded();
  await button.click();
  await expect(button).toContainText("merged");
});

test("photo sits after the location line on 375 and nothing overflows", async ({
  page,
}) => {
  test.skip(test.info().project.name !== "mobile", "375 layout only");
  await page.goto("/");
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > 375 + 1);
  expect(overflow).toBe(false);
  const location = page.getByText("Based in Thailand").first();
  const photo = page.locator(".photo-slot");
  const locBox = await location.boundingBox();
  const photoBox = await photo.boundingBox();
  expect(locBox && photoBox).toBeTruthy();
  if (locBox && photoBox) expect(photoBox.y).toBeGreaterThan(locBox.y);
});

test("axe has no violations", async ({ page }) => {
  test.skip(test.info().project.name === "mobile", "axe on desktop full page");
  const done = failOnHydrationErrors(page);
  await page.goto("/");
  await page.getByRole("heading", { level: 1 }).waitFor();
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations, JSON.stringify(results.violations, null, 2)).toEqual(
    [],
  );
  done();
});
