import crypto from "node:crypto";
import { expect, test } from "vitest";
import { buildCsp, inlineBlocks } from "./csp.mjs";
import { MOTION_SCRIPT, MOTION_SCRIPT_SHA256 } from "./motion-script";

const sha = (s: string) =>
  `sha256-${crypto.createHash("sha256").update(s, "utf8").digest("base64")}`;

test("the motion-script hash constant matches the script", () => {
  expect(sha(MOTION_SCRIPT)).toBe(MOTION_SCRIPT_SHA256);
});

test("inlineBlocks lists executable inline scripts, styles and style attributes only", () => {
  const html = [
    `<script>${MOTION_SCRIPT}</script>`,
    `<script type="application/ld+json">{"@type":"Person"}</script>`,
    `<script src="/_next/static/chunks/a.js" async=""></script>`,
    `<script>self.__next_f.push([0])</script>`,
    `<style>body{margin:0}</style>`,
    `<div style="font-family:system-ui,&quot;Segoe UI&quot;">x</div>`,
  ].join("");
  const blocks = inlineBlocks(html);
  expect(blocks.scripts).toEqual([MOTION_SCRIPT, "self.__next_f.push([0])"]);
  expect(blocks.styles).toEqual(["body{margin:0}"]);
  expect(blocks.styleAttrs).toEqual(['font-family:system-ui,"Segoe UI"']);
});

test("buildCsp allows scripts by hash only: no unsafe-inline or unsafe-eval", () => {
  const policy = buildCsp({
    scripts: [MOTION_SCRIPT_SHA256],
    styles: ["sha256-style"],
    styleAttrs: ["sha256-attr"],
  });
  const directives = Object.fromEntries(
    policy.split("; ").map((d) => {
      const [name, ...values] = d.split(" ");
      return [name, values];
    }),
  );
  expect(directives["script-src"]).toEqual(["'self'", `'${MOTION_SCRIPT_SHA256}'`]);
  expect(directives["style-src"]).toEqual([
    "'self'",
    "'sha256-style'",
    "'unsafe-hashes'",
    "'sha256-attr'",
  ]);
  expect(policy).not.toMatch(/unsafe-inline|unsafe-eval/);
  expect(directives["default-src"]).toEqual(["'self'"]);
  expect(directives["img-src"]).toEqual(["'self'", "data:"]);
  expect(directives["font-src"]).toEqual(["'self'"]);
  expect(directives["object-src"]).toEqual(["'none'"]);
  expect(directives["frame-ancestors"]).toEqual(["'none'"]);
});

test("buildCsp omits 'unsafe-hashes' when there are no style attributes", () => {
  expect(buildCsp({ scripts: [], styles: [] })).not.toMatch(/unsafe-hashes/);
});
