import { expect, type Page } from "@playwright/test";

export const HEADLINE =
  "I design the architecture that lets engineers and AI agents build software together.";

export const ORG_ORDER = [
  "My6Sense",
  "Fortscale",
  "HP SiteScope",
  "Playbuzz",
  "Guesty",
  "Align Technologies",
  "BigID",
  "Visit.Org",
  "Elementor",
  "Conifers",
  "Velora",
  "Tikal",
];

export const VIA_TIKAL_ORGS = [
  "Playbuzz",
  "Guesty",
  "Align Technologies",
  "BigID",
  "Elementor",
  "Conifers",
  "Velora",
];

export function failOnHydrationErrors(page: Page) {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() !== "error") return;
    const text = message.text();
    if (/hydrat/i.test(text)) errors.push(text);
  });
  page.on("pageerror", (error) => {
    if (/hydrat/i.test(error.message)) errors.push(error.message);
  });
  return () => {
    expect(errors, errors.join("\n")).toEqual([]);
  };
}

/** Fresh localStorage for a new test context; kept across in-test reloads. */
export const emptyStorageState = {
  cookies: [],
  origins: [
    {
      origin: "http://127.0.0.1:3311",
      localStorage: [] as { name: string; value: string }[],
    },
  ],
};

export async function entryButtons(page: Page) {
  return page.locator("ol.branches h3 button");
}

export function boxesOverlap(
  a: { x: number; y: number; width: number; height: number },
  b: { x: number; y: number; width: number; height: number },
): boolean {
  return !(
    a.x + a.width <= b.x ||
    b.x + b.width <= a.x ||
    a.y + a.height <= b.y ||
    b.y + b.height <= a.y
  );
}

/** `scaleX(1)` computes as an identity matrix. */
export async function emailUnderlineTransform(page: Page): Promise<string> {
  return page.locator(".contact-email").evaluate((el) => {
    return getComputedStyle(el, "::after").transform;
  });
}

export function isIdentityTransform(transform: string): boolean {
  if (transform === "none") return true;
  const match = transform.match(/^matrix\(([^)]+)\)$/);
  if (!match) return false;
  const [a, b, c, d] = match[1].split(",").map((value) => Number(value.trim()));
  return a === 1 && b === 0 && c === 0 && d === 1;
}
