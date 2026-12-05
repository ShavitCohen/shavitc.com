// Production gating check for the Player 1 Run game (see src/game/gate.ts).
// Builds the site as Vercel's production environment would (VERCEL_ENV=production)
// and fails if the Play section, the launcher or any placeholder fact reached the
// prerendered HTML or the RSC payload. The next step in CI rebuilds as usual.
import { execSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

execSync("npx next build", { stdio: "inherit", env: { ...process.env, VERCEL_ENV: "production" } });

const forbidden = ["Placeholder fact", 'id="play"', "Insert coin", "game=1", "Preview only"];
const root = path.join(".next", "server", "app");
const files = ["index.html", "index.rsc"].map((f) => path.join(root, f));
const problems = [];
for (const file of files) {
  if (!existsSync(file)) {
    problems.push(`${file} is missing`);
    continue;
  }
  const text = readFileSync(file, "utf8");
  for (const needle of forbidden) if (text.includes(needle)) problems.push(`${file} contains "${needle}"`);
}

// The game chunk (placeholder text lives in content/game.json) must not be reachable from the page either.
const html = existsSync(files[0]) ? readFileSync(files[0], "utf8") : "";
const referenced = [...html.matchAll(/\/_next\/static\/[^"')\s]+\.js/g)].map((m) => path.join(".next", m[0].replace("/_next/", "")));
for (const file of referenced) {
  if (existsSync(file) && readFileSync(file, "utf8").includes("Placeholder fact")) {
    problems.push(`${file} (loaded by the home page) contains placeholder facts`);
  }
}

if (problems.length) {
  console.error("[game-gating] FAILED\n - " + problems.join("\n - "));
  process.exit(1);
}
console.log(`[game-gating] production build hides the game: ${files.length} payloads and ${referenced.length} first-load scripts checked`);
