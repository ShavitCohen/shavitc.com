import { expect, type Page } from "@playwright/test";

export const HEADLINE =
  "I design the architecture that lets engineers and AI agents build software together.";

/** Display order on the site: newest first. */
export const ORG_NEWEST_FIRST = [
  "Tikal",
  "Velora",
  "Conifers",
  "Elementor",
  "Visit.Org",
  "BigID",
  "Align Technologies",
  "Guesty",
  "Playbuzz",
  "HP SiteScope",
  "Fortscale",
  "My6Sense",
];

export const VIA_TIKAL_ORGS = [
  "Velora",
  "Conifers",
  "Elementor",
  "BigID",
  "Align Technologies",
  "Guesty",
  "Playbuzz",
];

export const levelItems = (page: Page) => page.locator("ol.levels__track > li.level:not(.level--origins)");

export function failOnPageErrors(page: Page) {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  return () => {
    expect(errors, errors.join("\n")).toEqual([]);
  };
}

/** Scrolls through the whole page in steps so every scroll scene runs. */
export async function scrollThrough(page: Page) {
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  const step = await page.evaluate(() => innerHeight * 0.8);
  for (let y = 0; y <= height; y += step) {
    await page.evaluate((top) => window.scrollTo(0, top), y);
    await page.waitForTimeout(40);
  }
}

export async function horizontalOverflow(page: Page): Promise<number> {
  return page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
}
