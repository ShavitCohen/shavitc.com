import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { failOnPageErrors, horizontalOverflow, scrollThrough } from "./helpers";

test("axe has no violations (reduced motion, static layout)", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const done = failOnPageErrors(page);
  await page.goto("/");
  await page.getByRole("heading", { level: 1 }).waitFor();
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations, JSON.stringify(results.violations, null, 2)).toEqual([]);
  done();
});

test("axe has no violations with motion on", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-scenes", "on");
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations, JSON.stringify(results.violations, null, 2)).toEqual([]);
});

test("the skip link is first, visible on focus, and at least 44px", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to content" });
  await expect(skip).toBeFocused();
  const box = await skip.boundingBox();
  expect(box!.width).toBeGreaterThanOrEqual(44);
  expect(box!.height).toBeGreaterThanOrEqual(44);
});

test("keyboard reaches the HUD contact link with a visible 3px focus ring", async ({ page }) => {
  await page.goto("/");
  const contact = page.getByRole("link", { name: "Contact", exact: true });
  for (let i = 0; i < 12 && !(await contact.evaluate((el) => el === document.activeElement)); i++) {
    await page.keyboard.press("Tab");
  }
  await expect(contact).toBeFocused();
  const outline = await contact.evaluate((el) => {
    const style = getComputedStyle(el);
    return { width: style.outlineWidth, style: style.outlineStyle };
  });
  expect(outline).toEqual({ width: "3px", style: "solid" });
});

test("links have 44px targets", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const socials = ["Message Shavit on WhatsApp", "GitHub", "Instagram", "Facebook", "LinkedIn"] as const;
  const targets = [
    page.getByRole("link", { name: "Contact", exact: true }),
    page.getByRole("link", { name: "Message me on WhatsApp", exact: true }),
    page.getByRole("link", { name: "hello@shavitc.com" }),
    ...((page.viewportSize()?.width ?? 0) > 760
      ? socials.map((name) => page.locator("header").getByRole("link", { name, exact: true }))
      : []),
    ...socials.map((name) => page.getByRole("region", { name: "Contact" }).getByRole("link", { name, exact: true })),
    ...socials.map((name) => page.locator("footer").getByRole("link", { name, exact: true })),
    page.getByRole("link", { name: "Tikal profile", exact: true }),
    page.getByRole("link", { name: /orbit-ticket\.com/ }),
    page.getByRole("link", { name: /team-agent-skills/ }),
  ];
  for (const target of targets) {
    await target.scrollIntoViewIfNeeded();
    const box = await target.boundingBox();
    expect(box, "target should be measurable").toBeTruthy();
    expect(box!.height).toBeGreaterThanOrEqual(44);
  }
  const logoLinks = page.locator(".levels .level__logo-link");
  expect(await logoLinks.count()).toBeGreaterThanOrEqual(9);
  const logoCount = await logoLinks.count();
  for (let i = 0; i < logoCount; i++) {
    const target = logoLinks.nth(i);
    await target.scrollIntoViewIfNeeded();
    const box = await target.boundingBox();
    expect(box, `logo link ${i} should be measurable`).toBeTruthy();
    expect(box!.height).toBeGreaterThanOrEqual(44);
    expect(box!.width).toBeGreaterThanOrEqual(44);
  }
});

for (const reducedMotion of ["reduce", "no-preference"] as const) {
  test(`no horizontal overflow at 320 and the current width (${reducedMotion})`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion });
    await page.goto("/");
    await scrollThrough(page);
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    await page.setViewportSize({ width: 320, height: 720 });
    await page.goto("/");
    await scrollThrough(page);
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
  });
}

test("the headline stays inside the first viewport", async ({ page }) => {
  await page.goto("/");
  const box = await page.getByRole("heading", { level: 1 }).boundingBox();
  const viewport = page.viewportSize()!;
  expect(box!.y + box!.height).toBeLessThanOrEqual(viewport.height);
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(viewport.width);
});
