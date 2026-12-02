<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# shavitc.com

Shavit Cohen's personal site. Next.js App Router, TypeScript, deployed on Vercel.

## Commands

On the shared box, every lint, typecheck, test, and build run goes through `/workspace/bin/test-slot`.

- `npm run dev` — development server
- `npm run lint` — ESLint
- `npm run typecheck` — `tsc --noEmit`
- `npm test` — Vitest unit tests
- `npm run build` — production build via `scripts/build.mjs`: two `next build` passes that add the hash-based CSP (see Security headers). Use it, not a bare `next build`, for anything that ships; a bare `next build` serves no CSP header
- `npm start` — production server
- `npm run test:e2e` — Playwright Chromium smoke tests against the production server (build first)
- `bash scripts/ci-local.sh` — full local CI gate: `npm ci`, lint, typecheck, unit tests, build, Playwright Chromium install if needed, and the smoke test against the built app

`scripts/ci-local.sh` is the CI gate (playbook §61). After a PR is pushed, run `/workspace/bin/ci-local ShavitCohen/shavitc.com -p <PR>` once. Never post the `local-ci` status by hand.

## Structure

- `src/app` — App Router pages and layout, fonts, global tokens, robots, sitemap, metadata
- `content/site.json` — the only site-content file (hero, about, career, products, contact, UI strings, testimonials, feature switches). No CMS, no back office, no runtime editing, no database. Frozen Clarity facts win for titles, dates, and "via Tikal".
- `src/content/` — TypeScript types, a schema parser (`parseSiteContent`), and a loader that validates `content/site.json` at import time. The JSON file and parser are server-only (`import "server-only"`). Client components receive the needed fields as props from server components, or import types and the tiny `format-years` helper. Unit tests run the schema check and the frozen-fact assertions at build time (`ci-local`).
- `src/config/features.ts` — re-exports `features` from the JSON loader (`testimonials` is OFF by default)
- `src/components` — page sections, the career rail, and the merge HUD
- `src/hooks` / `src/context` — `useMergeProgress` and the merge provider (`localStorage` key `shavitc:merged:v1`, with an in-memory fallback when storage throws)
- `src/fonts` — Latin-subset Mona Sans and Newsreader variable woff2, plus each family's OFL 1.1 license text
- `src/lib/motion-script.ts` — pre-paint `data-motion` / `data-merged` gate (≤ 3s fallback)
- `src/lib/csp.mjs` — CSP policy builder and inline script/style extractor, shared by `next.config.ts` and `scripts/build.mjs`
- `e2e` — Playwright Chromium smokes, plus a 375×812 hasTouch project, tap-to-merge, axe, and a 375 node/name overlap check
- `public` — Orbit Ticket logo (displayed at 48px tall), OG image, favicons. Photo is a reserved 4:5 Mist slot until Shavit's portrait arrives.
- `scripts/ci-local.sh` — local CI gate
- `scripts/build.mjs` — two-pass production build that hashes the prerendered inline scripts/styles into the CSP and fails on drift
- `scripts/take-screenshots.mjs` — captures desktop and mobile production screenshots into `./screenshots` (gitignored) or `SCREENSHOT_DIR` (optional suffix argument, e.g. `-r2`)

## Feature switches

`content/site.json` → `features.testimonials` is **OFF** (`false`) by default. The `Testimonials` component reads that typed JSON and renders nothing when the switch is off. It must not include testimonial content. The testimonials array in the JSON is empty at launch; never add source letters to the repo.

## Public-repo rule

This repository is public. Never commit CVs, private mail, or testimonial source files (or copies of them). Do not add material from private research folders. Do not add a LinkedIn URL until Shavit says the profile is restored. Never feature Entry.today or Trade4me.

## Design

The pin is the frozen "Main line" direction on issue #1 (comment 7306161118, frozen in 7306835435), plus Clarity decisions 7305971029 and 7305996096, and later folded review addenda on that issue.

v1 is a single English page: a magazine profile whose career rail is a git graph the visitor merges. Six named colours, Mona Sans + Newsreader, square corners, no gradients or card kit. Motion is CSS plus IntersectionObserver only (the Motion library was omitted to stay under the 25 KB animation JS budget); native CSS scroll timelines are used where supported; text holds still. The headline is the un-animated LCP element. Respect `prefers-reduced-motion` with an expanded server default. Testimonials stay off. Photo is a reserved 4:5 placeholder until Shavit's portrait arrives (alt: "Portrait of Shavit Cohen"; do not use the old Tikal or GitHub images). Content is read only from the typed `content/site.json` object. Do not invent dates, skill-count numerals, or a LinkedIn link.

Tokens: Paper `#EEF1EC`, Ink `#121A17`, Slate `#4B5852`, Celadon `#A9C2B3` (non-text only), Mist `#DDE5DF`, Cobalt `#2340C8`. Focus ring is a 2px Cobalt outline with a 3px offset. No gradients, shadows, or untokened colours.

Fonts live in `src/fonts` and are loaded with `next/font/local` (only Mona Sans is preloaded; it uses `font-display: optional` so the headline LCP is not delayed by a swap). Global CSS is inlined in production (`experimental.inlineCss`) to avoid a render-blocking stylesheet request. Merge progress is stored at `shavitc:merged:v1` and must be read and written in try/catch, validating ids, with an in-memory fallback when storage is blocked so the merge game still works. A Broom audit/check is part of the pre-push packet (project-local install only; skill dirs, `skills-lock.json`, and `SLOP_REPORT.md` are gitignored).

## Security headers

`next.config.ts` sends `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options` and `Permissions-Policy` on every path, plus a hash-based `Content-Security-Policy` (#2) when built with `npm run build`. Every page is prerendered static, so the policy uses sha256 hashes, not nonces (a nonce would force per-request rendering and is incompatible with `cacheComponents`). `scripts/build.mjs` builds once, hashes every inline `<script>` (the motion gate and Next's Flight payload scripts), inline `<style>` and `style=""` attribute in `.next/server/app/**/*.html` (or `.next/server/route-cache/**`, where Next writes prerendered HTML when a deployment adapter such as Vercel's is active) into the gitignored `.csp-hashes.json`, rebuilds with the same build id so the HTML is byte-identical, and fails if the hashes drift or the routes manifest lacks the policy. `script-src` has no `unsafe-inline` or `unsafe-eval`; `style-src` uses `'unsafe-hashes'` only for the exact `style` attributes of Next's built-in 404 page. If you add a third-party script, font, image host or fetch target, extend `buildCsp` in `src/lib/csp.mjs`. `e2e/csp.spec.ts` fails on any CSP violation (JS, reduced-motion, no-JS and 404 paths) and checks that an unlisted inline script is blocked.
