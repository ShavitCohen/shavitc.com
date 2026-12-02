import { expect, test } from "@playwright/test";
import {
  ORG_ORDER,
  VIA_TIKAL_ORGS,
  emptyStorageState,
  emailUnderlineSize,
  entryButtons,
  isFullUnderline,
} from "./helpers";

test.use({ storageState: emptyStorageState });

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
});

test("career order, via Tikal, and undated entries", async ({ page }) => {
  await page.goto("/");
  const buttons = await entryButtons(page);
  await expect(buttons).toHaveCount(12);
  await expect(buttons).toHaveText(ORG_ORDER.map((org) => new RegExp(org)));

  for (const org of VIA_TIKAL_ORGS) {
    const entry = page.locator("ol.branches .entry", { hasText: org }).first();
    await expect(entry.getByText("via Tikal")).toBeVisible();
  }
  await expect(
    page.locator("ol.branches .entry", { hasText: "Visit.Org" }).getByText("via Tikal"),
  ).toHaveCount(0);
  await expect(
    page.locator("ol.branches .entry", { hasText: /^Tikal/ }).getByText("via Tikal"),
  ).toHaveCount(0);

  for (const org of ["Elementor", "Conifers", "Velora", "Tikal"]) {
    const entry = page.locator("ol.branches .entry").filter({ hasText: org }).last();
    await expect(entry).not.toHaveText(/\b(20\d{2})\b/);
  }

  await expect(
    page.getByText(
      "MSc, Computer Science: Social Media and Web Technology, Linnaeus University (Sweden)",
    ),
  ).toBeVisible();
  await expect(
    page.getByText(
      "BA, Instructional Technologies, Holon Institute of Technology",
    ),
  ).toBeVisible();
  await expect(page.locator(".roots")).not.toHaveText(/\b(20\d{2})\b/);
});

test("products, contact, and forbidden copy", async ({ page }) => {
  await page.goto("/");
  const body = await page.locator("body").innerText();
  expect(body).not.toMatch(/LinkedIn|Entry\.today|Trade4me/i);
  const tas = page.locator("article.product").filter({ hasText: "Team Agent Skills" });
  const tasText = await tas.innerText();
  expect(tasText).not.toMatch(/\b(eleven|ten|11|10)\b/i);
  expect(tasText).not.toMatch(/\bship\b/i);

  await expect(page.getByRole("heading", { name: "Orbit Ticket" })).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Team Agent Skills" }),
  ).toBeVisible();
  await expect(page.locator('img[alt="Orbit Ticket"]')).toHaveCount(0);
  await expect(page.locator(".product__logo")).toHaveAttribute("alt", "");

  const contact = page.getByRole("region", { name: "Contact" });
  await expect(contact.getByRole("link", { name: "GitHub" })).toHaveAttribute(
    "href",
    "https://github.com/ShavitCohen",
  );
  await expect(
    contact.getByRole("link", { name: "Tikal profile" }),
  ).toBeVisible();
  await expect(contact.getByRole("link")).toHaveCount(3);
});

test("photo slot is a reserved 4:5 frame and aria-hidden", async ({ page }) => {
  await page.goto("/");
  const slot = page.locator(".photo-slot");
  await expect(slot).toHaveAttribute("aria-hidden", "true");
  const box = await slot.boundingBox();
  expect(box).toBeTruthy();
  if (!box) return;
  expect(box.width / box.height).toBeCloseTo(4 / 5, 1);
});

test("security headers are present", async ({ page }) => {
  const response = await page.goto("/");
  expect(response).toBeTruthy();
  const headers = response!.headers();
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  expect(headers["x-frame-options"].toLowerCase()).toBe("deny");
});

test("years sit under the role at 375", async ({ page }) => {
  test.skip(test.info().project.name !== "mobile", "375 typography order");
  await page.goto("/");
  const entry = page.locator("ol.branches .entry").nth(0);
  await entry.scrollIntoViewIfNeeded();
  const role = await entry.locator(".entry__role").boundingBox();
  const years = await entry.locator(".entry__years").boundingBox();
  expect(role && years).toBeTruthy();
  if (role && years) {
    expect(years.y).toBeGreaterThanOrEqual(role.y + role.height - 1);
  }
});

test("the email underline is full length when motion is reduced", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator("#contact").scrollIntoViewIfNeeded();
  const size = await emailUnderlineSize(page);
  expect(isFullUnderline(size), size).toBe(true);
});

test("Person JSON-LD uses a plain email address", async ({ page }) => {
  await page.goto("/");
  const raw = await page.locator('script[type="application/ld+json"]').textContent();
  expect(raw).toBeTruthy();
  const data = JSON.parse(raw ?? "{}") as { email?: string; url?: string };
  expect(data.email).toBe("hello@shavitc.com");
  expect(data.url).toBe("https://www.shavitc.com");
});

test("canonical and share URLs use www.shavitc.com", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    "https://www.shavitc.com",
  );
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute(
    "content",
    "https://www.shavitc.com",
  );
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    "content",
    "https://www.shavitc.com/og.jpg",
  );
  await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute(
    "content",
    "https://www.shavitc.com/og.jpg",
  );

  const robots = await page.request.get("/robots.txt");
  expect(robots.ok()).toBe(true);
  expect(await robots.text()).toContain("https://www.shavitc.com/sitemap.xml");

  const sitemap = await page.request.get("/sitemap.xml");
  expect(sitemap.ok()).toBe(true);
  expect(await sitemap.text()).toContain("<loc>https://www.shavitc.com</loc>");
});

test("the Orbit Ticket logo is at least 40px tall", async ({ page }) => {
  await page.goto("/");
  const logo = page.locator(".product__logo");
  await logo.scrollIntoViewIfNeeded();
  const box = await logo.boundingBox();
  expect(box).toBeTruthy();
  if (!box) return;
  expect(box.height).toBeGreaterThanOrEqual(40);
});
