import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { expect, test } from "vitest";

// Palette rule (Shavit, 2 Dec 2026): every colour lives in src/app/theme.css.
const ROOT = path.resolve(__dirname, "..");
const THEME = path.join(ROOT, "app", "theme.css");
const COLOUR = /#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab|lab|lch)\(|(?<![-\w])(?:black|white|transparent)(?![-\w])/i;

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) return walk(full);
    return /\.(css|tsx?|mjs)$/.test(name) && !name.endsWith(".test.ts") ? [full] : [];
  });
}

test("no colour literal appears outside src/app/theme.css", () => {
  const offenders: string[] = [];
  for (const file of walk(ROOT)) {
    if (file === THEME) continue;
    readFileSync(file, "utf8")
      .split("\n")
      .forEach((line, i) => {
        // Skip comments and `#id` anchors in hrefs such as "#contact".
        const code = line.replace(/\/\*.*?\*\/|\/\/.*$/g, "").replace(/href="#[a-z-]+"/gi, "");
        if (COLOUR.test(code)) offenders.push(`${path.relative(ROOT, file)}:${i + 1}: ${line.trim()}`);
      });
  }
  expect(offenders, offenders.join("\n")).toEqual([]);
});

function tokens(): Map<string, string> {
  const map = new Map<string, string>();
  for (const m of readFileSync(THEME, "utf8").matchAll(/(--[a-z0-9-]+):\s*([^;]+);/g)) {
    map.set(m[1], m[2].replace(/\/\*.*?\*\//g, "").trim());
  }
  return map;
}

function resolve(map: Map<string, string>, name: string): string {
  let value = map.get(name);
  if (!value) throw new Error(`missing token ${name}`);
  for (let i = 0; i < 6; i++) {
    const ref = /^var\((--[a-z0-9-]+)\)$/.exec(value);
    if (!ref) break;
    value = map.get(ref[1]);
    if (!value) throw new Error(`missing token ${ref[1]}`);
  }
  return value;
}

function luminance(hex: string): number {
  const n = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(n.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

// [text token, background token]: every text pair on the page, WCAG AA (4.5:1).
const CONTRAST_PAIRS: Array<[string, string]> = [
  ["--ink", "--sky"],
  ["--ink", "--sky-dusk"],
  ["--night-accent", "--ink"], // player tag, HUD level
  ["--paper", "--ink"], // HUD, footer
  ["--paper", "--hill-4"], // hero copy, about
  ["--night-accent", "--hill-4"],
  ["--night-muted", "--hill-4"],
  ["--night-tag", "--hill-4"],
  ["--paper", "--night"],
  ["--night-accent", "--night"],
  ["--night-tag", "--night"],
  ["--night-muted", "--night"],
  ["--paper", "--night-hill"], // level text that overlaps the hills
  ["--night-muted", "--night-hill"],
  ["--night-accent", "--night-hill"],
  ["--ink", "--bonus-bg"],
  ["--bonus-muted", "--bonus-bg"],
  ["--ink", "--bonus-card"],
  ["--bonus-muted", "--bonus-card"],
  ["--ink", "--bonus-accent"],
  ["--ml-text", "--ml-bg"],
  ["--ml-dim", "--ml-bg"],
  ["--ml-index", "--ml-bg"],
  ["--ml-node", "--ml-bg"],
  ["--ml-signal", "--ml-bg"],
  ["--ink", "--contact-bg"],
  ["--locked-on-light", "--contact-bg"],
  ["--logo-color", "--night"],
  ["--logo-hover-color", "--night"],
];

test("every text pair in the palette meets WCAG AA (4.5:1)", () => {
  const map = tokens();
  const failing = CONTRAST_PAIRS.flatMap(([fg, bg]) => {
    const ratio = contrast(resolve(map, fg), resolve(map, bg));
    return ratio >= 4.5 ? [] : [`${fg} on ${bg}: ${ratio.toFixed(2)}:1`];
  });
  expect(failing, failing.join("\n")).toEqual([]);
});

test("the hill layers get darker toward the viewer so the parallax reads with depth", () => {
  const map = tokens();
  const lum = [1, 2, 3, 4].map((n) => luminance(resolve(map, `--hill-${n}`)));
  expect(lum[0]).toBeGreaterThan(lum[1]);
  expect(lum[1]).toBeGreaterThan(lum[2]);
  expect(lum[2]).toBeGreaterThan(lum[3]);
});

test("theme.css defines the hero, levels, merge line and UI tokens", () => {
  const css = readFileSync(THEME, "utf8");
  for (const token of ["--sky", "--hill-1", "--hill-4", "--ink", "--paper", "--night", "--go", "--ml-node", "--ml-signal", "--focus", "--logo-color", "--logo-filter", "--logo-hover-filter", "--logo-hover-color"]) {
    expect(css).toMatch(new RegExp(`${token}:`));
  }
});
