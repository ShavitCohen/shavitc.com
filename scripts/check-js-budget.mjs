#!/usr/bin/env node
// First-load JS budget for the home page (gzip). Run after `npm run build`.
// Sums every /_next/static script the prerendered "/" HTML loads. GSAP, ScrollTrigger and
// Lenis are imported dynamically after hydration, so they are reported separately and do
// not count against the first-load number (they are listed as "deferred motion").
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

const BUDGET_KB = 190;
const html = readFileSync(".next/server/app/index.html", "utf8");
const srcs = [...new Set([...html.matchAll(/<script[^>]+src="(\/_next\/static\/[^"]+\.js)"/g)].map((m) => m[1]))];
if (srcs.length === 0) {
  console.error("[budget] no /_next/static scripts found in .next/server/app/index.html");
  process.exit(1);
}
const gz = (file) => gzipSync(readFileSync(file), { level: 9 }).length;
const toPath = (src) => join(".next", src.replace(/^\/_next\//, ""));
let total = 0;
for (const src of srcs) {
  const size = gz(toPath(src));
  total += size;
  console.log(`[budget] ${(size / 1024).toFixed(1).padStart(7)} KB  ${src}`);
}
const kb = total / 1024;
console.log(`[budget] first-load JS (gzip): ${kb.toFixed(1)} KB / ${BUDGET_KB} KB`);

// Informational: the largest lazily loaded chunks (motion libraries live here).
const chunkDir = ".next/static/chunks";
if (existsSync(chunkDir)) {
  const loaded = new Set(srcs.map(toPath));
  const lazy = readdirSync(chunkDir)
    .filter((f) => f.endsWith(".js"))
    .map((f) => join(chunkDir, f))
    .filter((f) => !loaded.has(f))
    .map((f) => [f, gz(f)])
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3);
  for (const [f, s] of lazy) console.log(`[budget] deferred ${(s / 1024).toFixed(1)} KB  ${f}`);
}
if (kb > BUDGET_KB) {
  console.error(`[budget] over budget by ${(kb - BUDGET_KB).toFixed(1)} KB`);
  process.exit(1);
}
