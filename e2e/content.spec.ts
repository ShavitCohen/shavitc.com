import { expect, test } from "@playwright/test";
import { ORG_NEWEST_FIRST, VIA_TIKAL_ORGS, levelItems } from "./helpers";

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
});

test("experience is listed newest first, Level 12 down to Level 01", async ({ page }) => {
  await page.goto("/");
  const items = levelItems(page);
  await expect(items.locator(".level__org")).toHaveText(ORG_NEWEST_FIRST);
  await expect(items.first().locator(".level__tag")).toHaveText(/^Level 12 · Now/);
  await expect(items.last().locator(".level__tag")).toHaveText("Level 01 · 2013–2014");
});

test("via Tikal, undated roles, and education roots follow the frozen facts", async ({ page }) => {
  await page.goto("/");
  for (const org of VIA_TIKAL_ORGS) {
    const tag = levelItems(page).filter({ has: page.locator(".level__org", { hasText: new RegExp(`^${org}$`) }) }).locator(".level__tag");
    await expect(tag).toContainText("via Tikal");
  }
  for (const org of ["Visit.Org", "Tikal", "My6Sense"]) {
    const tag = levelItems(page).filter({ has: page.locator(".level__org", { hasText: new RegExp(`^${org}$`) }) }).locator(".level__tag");
    await expect(tag).not.toContainText("via Tikal");
  }
  for (const org of ["Elementor", "Conifers", "Velora", "Tikal"]) {
    const item = levelItems(page).filter({ has: page.locator(".level__org", { hasText: new RegExp(`^${org}$`) }) });
    await expect(item.locator(".level__tag")).not.toHaveText(/\b20\d{2}\b/);
  }
  await expect(
    page.getByText("MSc, Computer Science: Social Media and Web Technology, Linnaeus University (Sweden)"),
  ).toBeVisible();
  await expect(page.getByText("BA, Instructional Technologies, Holon Institute of Technology")).toBeVisible();
  await expect(page.locator(".roots")).not.toHaveText(/\b20\d{2}\b/);
});

test("products, contact, and forbidden copy", async ({ page }) => {
  await page.goto("/");
  const body = await page.locator("body").innerText();
  expect(body).not.toMatch(/Entry\.today|Trade4me|BANGKOK|PR #\d/i);
  const tasText = await page.getByRole("region", { name: "Team Agent Skills" }).innerText();
  expect(tasText).not.toMatch(/\b(eleven|ten|11|10)\b/i);
  expect(tasText).not.toMatch(/\bship\b/i);
  await expect(page.getByRole("heading", { name: "Orbit Ticket" })).toBeVisible();
  const orbitLink = page.getByRole("link", { name: /orbit-ticket\.com/ });
  await expect(orbitLink).toHaveCount(1);
  await expect(orbitLink).toHaveAttribute("href", "https://orbit-ticket.com");
  const bonus = page.getByRole("region", { name: "Orbit Ticket" });
  expect(await bonus.innerText()).not.toMatch(/github\.com|AGENTS\.md|view code/i);
  await expect(page.getByRole("heading", { name: "Team Agent Skills" })).toBeVisible();
  await expect(page.locator(".bonus__logo")).toHaveAttribute("alt", "");
  const contact = page.getByRole("region", { name: "Contact" });
  const socials = [
    { name: "GitHub", href: "https://github.com/ShavitCohen" },
    { name: "Instagram", href: "https://www.instagram.com/shavit_i_am/" },
    { name: "Facebook", href: "https://www.facebook.com/shavit.cohen" },
    { name: "LinkedIn", href: "https://www.linkedin.com/in/shavit-cohen-358b62320/" },
  ];
  for (const social of socials) {
    const link = contact.getByRole("link", { name: social.name, exact: true });
    await expect(link).toHaveAttribute("href", social.href);
    await expect(link).toHaveAttribute("rel", /(?:^|\s)me(?:\s|$)/);
    await expect(link).toHaveAttribute("rel", /noopener/);
  }
  await expect(contact.getByRole("link", { name: "Tikal profile" })).toBeVisible();
  await expect(contact.getByRole("link")).toHaveCount(6);
  const footer = page.locator("footer");
  for (const social of socials) {
    await expect(footer.getByRole("link", { name: social.name, exact: true })).toHaveAttribute("href", social.href);
  }
  const headerSocials = page.locator("header").getByRole("link", { name: /GitHub|Instagram|Facebook|LinkedIn/ });
  if ((page.viewportSize()?.width ?? 0) > 760) {
    for (const social of socials) {
      await expect(page.locator("header").getByRole("link", { name: social.name, exact: true })).toHaveAttribute("href", social.href);
    }
  } else {
    await expect(headerSocials).toHaveCount(0);
  }
  await expect(page.getByRole("img", { name: "Tikal logo" })).toBeVisible();
  await expect(page.getByRole("img", { name: "My6Sense logo" })).toBeVisible();
  await expect(page.locator(".level__wordmark")).toHaveText("Fortscale");
});

test("the merge line ends on the human merge", async ({ page }) => {
  await page.goto("/");
  const stations = page.locator("ol.mergeline__track > li .station__label");
  await expect(stations).toHaveText(["ticket", "pull request", "review", "fixes", "QA", "No skill merges."]);
  await expect(page.locator(".station--human")).toContainText("A person still makes every merge.");
});

test("the portrait loads from this site", async ({ page }) => {
  await page.goto("/");
  const photo = page.getByRole("img", { name: "Portrait of Shavit Cohen" });
  await expect.poll(() => photo.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth)).toBeGreaterThan(0);
  const src = await photo.evaluate((img: HTMLImageElement) => new URL(img.currentSrc).origin);
  expect(src).toBe(new URL(page.url()).origin);
});

test("security headers are present", async ({ page }) => {
  const response = await page.goto("/");
  const headers = response!.headers();
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  expect(headers["x-frame-options"].toLowerCase()).toBe("deny");
});

test("Person JSON-LD uses a plain email address", async ({ page }) => {
  await page.goto("/");
  const raw = await page.locator('script[type="application/ld+json"]').textContent();
  const data = JSON.parse(raw ?? "{}") as { email?: string };
  expect(data.email).toBe("hello@shavitc.com");
});
