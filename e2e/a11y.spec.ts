import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { boxesOverlap, emptyStorageState, entryButtons, failOnHydrationErrors } from "./helpers";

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
    expect(box.width).toBeGreaterThanOrEqual(44);
    expect(box.height).toBeGreaterThanOrEqual(44);
  }
});

test("entry headers stay h3 buttons with merged state in the name", async ({
  page,
}) => {
  await page.goto("/");
  const button = (await entryButtons(page)).nth(0);
  await expect(button).toHaveAttribute("aria-expanded", "true"); // reduced motion: expanded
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

test("unmerged entries are collapsed to assistive tech when motion is on", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await expect((await entryButtons(page)).nth(0)).toHaveAttribute(
    "aria-expanded",
    "false",
  );
});

test("merge nodes do not overlap company names at 375", async ({ page }) => {
  test.skip(test.info().project.name !== "mobile", "375 layout only");
  async function assertNoOverlap() {
    const entries = page.locator("ol.branches .entry");
    await expect(entries).toHaveCount(12);
    const count = await entries.count();
    for (let index = 0; index < count; index += 1) {
      const entry = entries.nth(index);
      await entry.scrollIntoViewIfNeeded();
      const nodeBox = await entry.locator(".merge-node").boundingBox();
      const orgBox = await entry.locator(".entry__org").boundingBox();
      expect(nodeBox, `node box ${index}`).toBeTruthy();
      expect(orgBox, `org box ${index}`).toBeTruthy();
      if (!nodeBox || !orgBox) continue;
      expect(
        boxesOverlap(nodeBox, orgBox),
        `entry ${index} merge node overlaps the company name`,
      ).toBe(false);
    }
  }

  await page.goto("/");
  await assertNoOverlap();
  await (await entryButtons(page)).nth(0).click();
  await assertNoOverlap();

  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.reload();
  await assertNoOverlap();
});

test("axe has no violations", async ({ page }) => {
  const done = failOnHydrationErrors(page);
  await page.goto("/");
  await page.getByRole("heading", { level: 1 }).waitFor();
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations, JSON.stringify(results.violations, null, 2)).toEqual(
    [],
  );
  done();
});
