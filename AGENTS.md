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
- `npm start` — production server
- `npm run test:e2e` — Playwright Chromium smoke tests against the production server (build first)
- `bash scripts/ci-local.sh` — full local CI gate: `npm ci`, lint, typecheck, unit tests, build, Playwright Chromium install if needed, and the smoke test against the built app

`scripts/ci-local.sh` is the CI gate (playbook §61). After a PR is pushed, run `/workspace/bin/ci-local ShavitCohen/shavitc.com -p <PR>` once. Never post the `local-ci` status by hand.

## Structure

- `src/app` — App Router pages and layout
- `src/config/features.ts` — feature switches (`testimonials` is OFF by default)
- `src/config/site.ts` — site config that re-exports those switches as `site.features`
- `src/content/` — static content modules (career, hero, about, products, contact, UI strings, empty testimonials). No database. Frozen Clarity facts win over draft copy for titles, dates, and "via Tikal".
- `src/components` — UI components
- `e2e` — Playwright smoke tests
- `public` — static assets
- `scripts/ci-local.sh` — local CI gate

## Feature switches

`src/config/features.ts` exposes `testimonials`, which is **OFF** (`false`) by default. The `Testimonials` component renders nothing when the switch is off and must not include testimonial content.

## Public-repo rule

This repository is public. Never commit CVs, private mail, or testimonial source files (or copies of them). Do not add material from private research folders.

## Design

Do not add visual design until a UX design direction is posted on issue #1. Structural sections and the frozen headline are fine.
