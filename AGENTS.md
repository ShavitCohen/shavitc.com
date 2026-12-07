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
- `npm run build` — production build
- `npm run check:budget` — first-load JS budget for `/` (190 KB gzip, after a build)
- `npm start` — production server
- `npm run test:e2e` — Playwright Chromium smoke tests against the production server (build first)
- `bash scripts/ci-local.sh` — full local CI gate: `npm ci`, lint, typecheck, unit tests, build, JS budget, Playwright Chromium install if needed, and the smoke test against the built app

`scripts/ci-local.sh` is the CI gate (playbook §61). After a PR is pushed, run `/workspace/bin/ci-local ShavitCohen/shavitc.com -p <PR>` once. Never post the `local-ci` status by hand.

## Structure

- `src/app` — App Router page and layout, `theme.css` (the only colour file), `globals.css`, fonts, robots, sitemap, metadata
- `content/site.json` — the only site-content file (hero, about, career, products, contact, UI strings, testimonials, feature switches). No CMS, no back office, no runtime editing, no database. Frozen Clarity facts win for titles, dates, and "via Tikal". Career branches stay chronological in the JSON; the page shows them newest first through `careerNewestFirst` in `src/content/site.ts`.
- `src/content/` — TypeScript types, a schema parser (`parseSiteContent`), and a loader that validates `content/site.json` at import time (server-only). `photo.ts` is the single import point for the portrait.
- `src/assets/player-photo.webp` — the portrait ("Player 1"). Currently the Tikal profile photo with its background removed (520×510), as a placeholder.
- `src/config/features.ts` — re-exports `features` from the JSON loader (`testimonials` is OFF by default)
- `src/components` — Hud (XP bar), HeroScene + Ridges, Stats, Levels + PixelSprite, BonusLevel (Orbit Ticket), MergeLine (Team Agent Skills), Contact, SiteFooter, Testimonials, SceneMotion
- `src/lib/motion-script.ts` — pre-paint `data-motion` gate (≤ 3s fallback when hydration never happens)
- `src/lib/scenes.ts` — all scroll motion: GSAP + ScrollTrigger + Lenis, dynamically imported after hydration
- `e2e` — Playwright: Chromium 1280 and a 390×844 hasTouch project; smoke, content, no-JS, axe in both motion modes, 44px targets, overflow at 320
- `public` — Orbit Ticket logo, OG image, favicons
- `scripts/ci-local.sh` — local CI gate
- `scripts/check-js-budget.mjs` — first-load JS budget (gzip) from the prerendered `/` HTML
- `scripts/take-screenshots.mjs` — captures desktop and mobile production screenshots into `./screenshots` (gitignored) or `SCREENSHOT_DIR`

## Feature switches

`content/site.json` → `features.testimonials` is **OFF** (`false`) by default. The `Testimonials` component reads that typed JSON and renders nothing when the switch is off. It must not include testimonial content. The testimonials array in the JSON is empty at launch; never add source letters to the repo.

## Public-repo rule

This repository is public. Never commit CVs, private mail, or testimonial source files (or copies of them). Do not add material from private research folders. The LinkedIn profile is https://www.linkedin.com/in/shavit-cohen-358b62320/. Never feature Entry.today or Trade4me.

## Design

v2 is pinned on issue #9. Shavit picked concept B, "Levels": a Firewatch-style, layered dusk-hills side-scroller. His photo is "Player 1" and the career runs as levels, newest first (Level 12 Tikal → Level 01 My6Sense), with an XP bar. Concept A's "merge line" is used for the Team Agent Skills showcase. Do not invent labels, numbers, places or telemetry; all copy comes from `content/site.json`.

### Palette (one file)

Every colour is a custom property in `src/app/theme.css`. The palette is concept C (white, ink, acid `#D4FF2E` and its greys): swatches at the top (`--white`, `--ink`, `--acid`, `--grey-*`), then roles (sky, sun, `--hill-1`…`--hill-4` light to dark so depth reads, levels world, sprite, Orbit Ticket section, merge line, contact, `--photo-filter` for the portrait). Nothing else may contain a colour literal (hex, rgb/hsl/oklch, `black`/`white`/`transparent`), including SVG fills (use classes or `fill: var(--…)` in CSS) and GSAP/JS code. Use classes or CSS variables. `src/app/theme.test.ts` enforces this. To change the palette, edit only `theme.css`. `theme.test.ts` checks every text pair listed in `CONTRAST_PAIRS` for WCAG AA (4.5:1) and that the hills get darker toward the viewer; axe also runs in CI.

### Photo swap

Replace `src/assets/player-photo.webp` with the new portrait under the same name. A transparent-background cutout looks best, at about 1000px or more on the long edge. `src/content/photo.ts` holds the import and the alt text ("Portrait of Shavit Cohen"). No other file changes.

### Motion

The server markup is the static layout: the no-JS and reduced-motion default. After hydration, `startScenes()` loads GSAP, ScrollTrigger and Lenis, sets `html[data-scenes="on"]`, and adds `.is-scene` to sections. The hero uses per-layer lag parallax; it is not pinned, and the name and headline hold still because they are the LCP. Levels and the merge line are pinned and scrubbed. Animate only transforms and opacity. Everything is reverted on cleanup. The hero also builds itself on load and keeps breathing (ridges sway, portrait floats). Motion is allowed unless the visitor asks otherwise: a saved choice (the Motion button, `localStorage` key `shavitc:motion`) wins, else the system `prefers-reduced-motion` setting. No timeout or error listener may ever switch motion off (a stray third-party error once did). Pinned stages fall back to the static layout when their text does not fit the viewport (`stageFits` in `scenes.ts`). Do not add inline `style=""` attributes in server markup (the hash-based CSP in #7 hashes them); GSAP's CSSOM writes are fine.

### Orbit Ticket section

It is about the stack and the architecture decisions, not features or pricing. The only public product link is `https://orbit-ticket.com`. Do not link to a private product repository, and do not cite private file paths or add a source / view-code CTA. Team Agent Skills stays linked to its public GitHub repo. Do not invent claims.

### Company logos

Every career employer on the site has a logo (or a typographic wordmark if no official mark could be found). Official artwork lives in `src/assets/logos`, with provenance in `SOURCES.md` there. Do not add Entry.today or Trade4me. Marks are tinted through `--logo-filter` / `--logo-color` / `--logo-hover-filter` in `src/app/theme.css` only; do not hard-code logo colours in components. Logos are lazy-loaded and must stay out of the LCP path (the hero `h1`).

Where a logo exists, do not also show the company name as visible text: the logo stands alone, large enough to read at 1440 and 390. The name remains the accessible name (visually hidden text in the level heading) and is still in the document for SEO. Fortscale keeps its typographic wordmark.

A logo or wordmark is a link only when `career.branches[].website` is a live https homepage that still belongs to that company (`target=_blank`, `rel=noopener noreferrer`, 44px target, visible focus, hover via theme tokens). Skip the link for dead, parked, or repurposed domains. Current decisions: Fortscale (fortscale.com is parked), Playbuzz (playbuzz.com is a different property), and HP SiteScope (no standalone product page; the mark is the HP logo, not OpenText) are unlinked. Verified URLs and the reasoning are in `src/assets/logos/SOURCES.md`.

### Social links

GitHub, Instagram, Facebook and LinkedIn are listed in `content/site.json` as `socials` and shown in the header, footer and contact section. A profile with an empty `href` is not rendered. The current URLs are `https://github.com/ShavitCohen`, `https://www.instagram.com/shavit_i_am/`, `https://www.facebook.com/shavit.cohen` and `https://www.linkedin.com/in/shavit-cohen-358b62320/`.

### Buttons, links and labels

One interactive language, documented in `docs/ui-buttons.md` (CSS at the end of `src/app/globals.css`, one colour role `--ui-press-shadow` in `theme.css`). A filled or outlined square with a label is a button (`.btn--primary`, `.btn--secondary`, `.btn--icon`); an underline is a link; plain text, a dot, a rule or a bullet is a label and must never get a border box, fill, pointer cursor or hover. WhatsApp is the primary contact action; email is the secondary button under it. Hover is only for `(hover: hover) and (pointer: fine)`. Use these classes for any new control.

### Fonts and budget

Fonts are Anybody (display, variable width, preloaded, `display: optional`), Inter Tight (body) and Silkscreen (pixel labels), all via `next/font/google` (self-hosted at build). Global CSS is inlined (`experimental.inlineCss`). The first-load JS budget is 190 KB gzip (raised from 140 KB by Shavit for v2), checked by `npm run check:budget`; the motion libraries are deferred chunks. Mobile LCP must stay ≤ 1.8 s. A Broom audit/check is part of the pre-push packet (project-local install only; skill dirs, `skills-lock.json`, and `SLOP_REPORT.md` are gitignored).
