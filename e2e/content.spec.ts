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
  const visit = levelItems(page).filter({ has: page.locator(".level__org", { hasText: /^Visit\.Org$/ }) });
  await expect(visit.locator(".level__detail")).toHaveText(
    "I joined Visit.org's development team, where we built the platform its non-profit partner organizations work in. Node.js on the backend, Svelte on the frontend.",
  );
  const align = levelItems(page).filter({ has: page.locator(".level__org", { hasText: /^Align Technologies$/ }) });
  await expect(align.locator(".level__detail")).toHaveText(
    "I helped Align's dev team work through hard problems in their customer-facing application, and migrated their 3D model viewer from a Java application to JavaScript, rebuilt in React and three.js.",
  );
  await expect(align.locator(".level__tag")).toContainText("via Tikal");
  const fortscale = levelItems(page).filter({ has: page.locator(".level__org", { hasText: /^Fortscale$/ }) });
  await expect(fortscale.locator(".level__detail")).toHaveText(
    "Fortscale was a security start-up that detected insider threats such as data theft, brute-force attacks and unauthorized access. I built its Angular product interface with interactive d3.js visualizations, configurable JSON-driven modules, and the client-side test infrastructure in Karma, alongside Java server tests.",
  );
  const my6sense = levelItems(page).filter({ has: page.locator(".level__org", { hasText: /^My6Sense$/ }) });
  await expect(my6sense.locator(".level__detail")).toHaveText(
    "My6Sense used machine learning to match people with content and suggest relevant ads across blogs and mobile apps. I built its back office end to end: Angular on the front, with roles and permissions, and Node.js with MySQL behind it, including OAuth sign-in, REST APIs and the build pipeline.",
  );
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
    { name: "Message Shavit on WhatsApp", href: "https://wa.me/972545801898?text=Hi%20Shavit%2C%20I%20found%20you%20on%20shavitc.com", relMe: false },
    { name: "GitHub", href: "https://github.com/ShavitCohen", relMe: true },
    { name: "Instagram", href: "https://www.instagram.com/shavit_i_am/", relMe: true },
    { name: "Facebook", href: "https://www.facebook.com/shavit.cohen", relMe: true },
    { name: "LinkedIn", href: "https://www.linkedin.com/in/shavit-cohen-358b62320/", relMe: true },
  ];
  const whatsappCta = contact.getByRole("link", { name: "Message me on WhatsApp", exact: true });
  await expect(whatsappCta).toHaveAttribute("href", "https://wa.me/972545801898?text=Hi%20Shavit%2C%20I%20found%20you%20on%20shavitc.com");
  await expect(whatsappCta).toHaveAttribute("target", "_blank");
  await expect(whatsappCta).toHaveAttribute("rel", /noopener/);
  await expect(contact.getByRole("link", { name: "hello@shavitc.com" })).toHaveAttribute("href", "mailto:hello@shavitc.com");
  for (const social of socials) {
    const link = contact.getByRole("link", { name: social.name, exact: true });
    await expect(link).toHaveAttribute("href", social.href);
    await expect(link).toHaveAttribute("rel", /noopener/);
    if (social.relMe) await expect(link).toHaveAttribute("rel", /(?:^|\s)me(?:\s|$)/);
    else await expect(link).not.toHaveAttribute("rel", /(?:^|\s)me(?:\s|$)/);
  }
  await expect(contact.getByRole("link", { name: "Tikal profile" })).toBeVisible();
  await expect(contact.getByRole("link")).toHaveCount(8);
  const footer = page.locator("footer");
  for (const social of socials) {
    await expect(footer.getByRole("link", { name: social.name, exact: true })).toHaveAttribute("href", social.href);
  }
  const headerSocials = page.locator("header").getByRole("link", { name: /Message Shavit on WhatsApp|GitHub|Instagram|Facebook|LinkedIn/ });
  if ((page.viewportSize()?.width ?? 0) > 760) {
    for (const social of socials) {
      await expect(page.locator("header").getByRole("link", { name: social.name, exact: true })).toHaveAttribute("href", social.href);
    }
  } else {
    await expect(headerSocials).toHaveCount(0);
  }
  await expect(page.locator(".level__wordmark")).toHaveCount(0);
});

test("career logos are the visible name and link to the company when the site is live", async ({ page }) => {
  await page.goto("/");
  const linked = [
    { org: "Tikal", href: "https://www.tikalk.com/" },
    { org: "Velora", href: "https://www.joinvelora.com/" },
    { org: "Conifers", href: "https://www.conifers.ai/" },
    { org: "Elementor", href: "https://elementor.com/" },
    { org: "Visit.Org", href: "https://www.visit.org/" },
    { org: "BigID", href: "https://bigid.com/" },
    { org: "Align Technologies", href: "https://www.aligntech.com/" },
    { org: "Guesty", href: "https://www.guesty.com/" },
    { org: "My6Sense", href: "https://my6sense.com/" },
  ];
  const unlinked = ["Fortscale", "Playbuzz", "HP SiteScope"];
  for (const { org, href } of linked) {
    const item = levelItems(page).filter({ has: page.locator(".level__org", { hasText: new RegExp(`^${org}$`) }) });
    const link = item.getByRole("link", { name: org, exact: true });
    await expect(link).toHaveAttribute("href", href);
    await expect(link).toHaveAttribute("target", "_blank");
    await expect(link).toHaveAttribute("rel", "noopener noreferrer");
    await expect(item.locator(".level__org .visually-hidden")).toHaveText(org);
    await expect(item.locator(".level__logo")).toHaveAttribute("alt", "");
    // The company name is not shown as visible text beside the logo.
    const visibleName = await item.locator(".level__org").evaluate((el) => {
      const walk = (node: Node): string => {
        if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? "";
        if (!(node instanceof HTMLElement)) return "";
        if (node.classList.contains("visually-hidden")) return "";
        return [...node.childNodes].map(walk).join("");
      };
      return walk(el).replace(/\s+/g, " ").trim();
    });
    expect(visibleName, `${org} should not show a visible name beside its logo`).toBe("");
  }
  // Fortscale is unlinked (parked domain) but now has an official mark, like Playbuzz and HP.
  const logoOrgs = [...linked.map((item) => item.org), "Fortscale"];
  for (const org of logoOrgs) {
    const item = levelItems(page).filter({ has: page.locator(".level__org", { hasText: new RegExp(`^${org}$`) }) });
    await expect(item.locator(".level__org .visually-hidden")).toHaveText(org);
    await expect(item.locator(".level__logo")).toHaveAttribute("alt", "");
    const visibleName = await item.locator(".level__org").evaluate((el) => {
      const walk = (node: Node): string => {
        if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? "";
        if (!(node instanceof HTMLElement)) return "";
        if (node.classList.contains("visually-hidden")) return "";
        return [...node.childNodes].map(walk).join("");
      };
      return walk(el).replace(/\s+/g, " ").trim();
    });
    expect(visibleName, `${org} should not show a visible name beside its logo`).toBe("");
  }
  for (const org of unlinked) {
    const item = levelItems(page).filter({ has: page.locator(".level__org", { hasText: new RegExp(`^${org}$`) }) });
    await expect(item.getByRole("link")).toHaveCount(0);
  }
  await expect(page.getByRole("heading", { name: "Tikal", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Fortscale", exact: true })).toBeVisible();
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

test("the page has Open Graph and Twitter tags that unfurl to this site", async ({ page }) => {
  const response = await page.goto("/");
  expect(response?.ok()).toBe(true);
  const ogTitle = page.locator('meta[property="og:title"]');
  const ogDesc = page.locator('meta[property="og:description"]');
  const ogImage = page.locator('meta[property="og:image"]');
  const ogUrl = page.locator('meta[property="og:url"]');
  await expect(ogTitle).toHaveAttribute("content", /Shavit Cohen/);
  await expect(ogDesc).toHaveAttribute("content", /architecture that lets engineers and AI agents/);
  await expect(ogUrl).toHaveAttribute("content", "https://www.shavitc.com");
  const image = await ogImage.getAttribute("content");
  expect(image).toMatch(/^https:\/\/www\.shavitc\.com\/og\.jpg/);
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute("content", "summary_large_image");
  await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute("content", /og\.jpg/);
  // Fetch the file from this preview, not from production (metadataBase is www).
  const img = await page.request.get(new URL("/og.jpg", page.url()).href);
  expect(img.ok()).toBe(true);
  expect(img.headers()["content-type"]).toMatch(/image\/(jpeg|jpg|png)/);
  expect((await img.body()).byteLength).toBeGreaterThan(20_000);
});
