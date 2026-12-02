#!/usr/bin/env node
// Production build with a hash-based CSP that keeps every page static (#2).
//
// Next.js prerenders "/" at build time, and its inline scripts (the pre-paint
// motion gate plus Next's Flight payload scripts) are fixed bytes in that
// HTML. A nonce would force per-request rendering, so instead:
//   1. next build (pass 1), with no CSP header;
//   2. hash every inline script and style in the prerendered HTML and write
//      them, plus the pass-1 build id, to .csp-hashes.json;
//   3. next build (pass 2) with that build id, so the HTML is byte-identical,
//      and next.config.ts serves the hashed policy as a response header;
//   4. verify: the pass-2 HTML must hash to the same set, and the routes
//      manifest must carry the policy. Any drift fails the build.
import { spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { buildCsp, CSP_HASHES_FILE, CSP_PASS_ENV, inlineBlocks } from "../src/lib/csp.mjs";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
// Prerendered HTML lives in .next/server/app by default. When a deployment
// adapter is active (Vercel sets NEXT_ADAPTER_PATH), Next writes it to
// .next/server/route-cache/<kind>/<hash>/ instead, so read both.
const htmlDirs = [".next/server/app", ".next/server/route-cache"].map((d) => path.join(root, d));
const hashesFile = path.join(root, CSP_HASHES_FILE);

function nextBuild(env) {
  const r = spawnSync("npx", ["next", "build"], { cwd: root, stdio: "inherit", env: { ...process.env, ...env } });
  if (r.status !== 0) process.exit(r.status ?? 1);
}

function htmlFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return htmlFiles(p);
    return e.name.endsWith(".html") ? [p] : [];
  });
}

const sha = (s) => `sha256-${crypto.createHash("sha256").update(s, "utf8").digest("base64")}`;

function collect() {
  const scripts = new Set();
  const styles = new Set();
  const styleAttrs = new Set();
  const files = htmlDirs.flatMap(htmlFiles);
  if (files.length === 0) {
    throw new Error("no prerendered HTML found in .next/server/app or .next/server/route-cache");
  }
  for (const file of files) {
    const blocks = inlineBlocks(fs.readFileSync(file, "utf8"));
    blocks.scripts.forEach((s) => scripts.add(sha(s)));
    blocks.styles.forEach((s) => styles.add(sha(s)));
    blocks.styleAttrs.forEach((s) => styleAttrs.add(sha(s)));
  }
  const sorted = (set) => [...set].sort();
  return { scripts: sorted(scripts), styles: sorted(styles), styleAttrs: sorted(styleAttrs), pages: files.length };
}

fs.rmSync(hashesFile, { force: true });

console.log("[build] pass 1: next build");
nextBuild({});
const first = collect();
const buildId = fs.readFileSync(path.join(root, ".next/BUILD_ID"), "utf8").trim();
fs.writeFileSync(
  hashesFile,
  `${JSON.stringify({ buildId, scripts: first.scripts, styles: first.styles, styleAttrs: first.styleAttrs }, null, 2)}\n`,
);
console.log(
  `[build] ${first.scripts.length} script, ${first.styles.length} style and ${first.styleAttrs.length} style-attribute hashes from ${first.pages} pages`,
);

console.log("[build] pass 2: next build with the hashed CSP");
nextBuild({ [CSP_PASS_ENV]: "1" });
const second = collect();

const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
if (
  !same(first.scripts, second.scripts) ||
  !same(first.styles, second.styles) ||
  !same(first.styleAttrs, second.styleAttrs)
) {
  console.error("[build] CSP check failed: pass 2 inline scripts/styles differ from pass 1");
  process.exit(1);
}
const manifest = fs.readFileSync(path.join(root, ".next/routes-manifest.json"), "utf8");
const policy = buildCsp(first);
if (!manifest.includes(JSON.stringify(policy).slice(1, -1))) {
  console.error("[build] CSP check failed: the routes manifest does not carry the hashed policy");
  process.exit(1);
}
console.log("[build] CSP check passed: every inline script and style is hashed");
