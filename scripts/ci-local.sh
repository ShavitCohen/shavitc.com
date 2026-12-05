#!/usr/bin/env bash
# Local CI for ShavitCohen/shavitc.com. This script is the gate (playbook §61).
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"

echo "[ci-local] node $(node -v), npm $(npm -v), HEAD $(git rev-parse --short HEAD)"
export CI=true

step() { echo; echo "[ci-local] ==== $* ($(date +%T))"; }

step "Install"
npm ci

step "Lint"
npm run lint

step "Typecheck"
npm run typecheck

step "Unit tests"
npm test

step "Game gating (VERCEL_ENV=production build must hide the game)"
npm run check:game-gating

step "Production build"
npm run build

step "First-load JS budget (190 KB gzip)"
npm run check:budget

step "Install Playwright Chromium (if needed)"
npx playwright install chromium

step "Playwright smoke (production server)"
npm run test:e2e

echo
echo "[ci-local] ALL STEPS PASSED"
