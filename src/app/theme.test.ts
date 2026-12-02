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

test("theme.css defines the hero, levels, merge line and UI tokens", () => {
  const css = readFileSync(THEME, "utf8");
  for (const token of ["--sky", "--hill-1", "--hill-4", "--ink", "--paper", "--night", "--go", "--ml-node", "--ml-signal", "--focus"]) {
    expect(css).toMatch(new RegExp(`${token}:`));
  }
});
