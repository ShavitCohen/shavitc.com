import { chromium } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const baseURL = process.env.SCREENSHOT_BASE_URL ?? "http://127.0.0.1:3311";
const out = process.env.SCREENSHOT_DIR ?? resolve(repoRoot, "screenshots");
const suffix = process.argv[2] ?? "";
await mkdir(out, { recursive: true });

const browser = await chromium.launch();

async function shot(name, options, fn) {
  const page = await browser.newPage(options);
  await page.goto(baseURL, { waitUntil: "networkidle" });
  await fn(page, `${name}${suffix}`);
  await page.close();
}

const desktop = { viewport: { width: 1440, height: 900 } };
const mobile = {
  viewport: { width: 375, height: 812 },
  hasTouch: true,
  isMobile: true,
};

const only = process.argv.includes("--mobile-375");

if (!only) {
  await shot("desktop-1440-hero", desktop, async (page, name) => {
    await page.screenshot({ path: `${out}/${name}.png` });
  });
  await shot("desktop-1440-work", desktop, async (page, name) => {
    await page.locator('section[aria-labelledby="levels-title"]').scrollIntoViewIfNeeded();
    await page.screenshot({ path: `${out}/${name}.png` });
  });
  await shot("desktop-1440-products", desktop, async (page, name) => {
    await page.locator('section[aria-labelledby="tas-title"]').scrollIntoViewIfNeeded();
    await page.screenshot({ path: `${out}/${name}.png` });
  });
  await shot("desktop-1440-contact", desktop, async (page, name) => {
    await page.locator("#contact").scrollIntoViewIfNeeded();
    await page.screenshot({ path: `${out}/${name}.png` });
  });
  await shot("desktop-1440-full", desktop, async (page, name) => {
    await page.screenshot({ path: `${out}/${name}.png`, fullPage: true });
  });
  await shot("desktop-1440-reduced-motion-work", desktop, async (page, name) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.reload({ waitUntil: "networkidle" });
    await page.locator('section[aria-labelledby="levels-title"]').scrollIntoViewIfNeeded();
    await page.screenshot({ path: `${out}/${name}.png` });
  });
}

await shot("mobile-375-hero", mobile, async (page, name) => {
  await page.screenshot({ path: `${out}/${name}.png` });
});
await shot("mobile-375-full", mobile, async (page, name) => {
  await page.screenshot({ path: `${out}/${name}.png`, fullPage: true });
});
await shot("mobile-375-reduced-motion", mobile, async (page, name) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload({ waitUntil: "networkidle" });
  await page.locator('section[aria-labelledby="levels-title"]').scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${out}/${name}.png` });
});

await browser.close();
console.log("screenshots written to", out, "suffix", suffix || "(none)");
