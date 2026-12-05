// Production gating check for the Player 1 Run game (see src/game/gate.ts).
// Builds the site as Vercel's production environment would (VERCEL_ENV=production).
// Placeholder facts can never appear on a production build. When features.game is
// on (and there are no placeholders) the Play section is allowed; fact sentences
// must still stay out of the prerendered HTML, the RSC payload, and first-load
// scripts (the lazy game chunk may contain them). When the switch is off, the
// Play section must not appear at all.
import { execSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

execSync("npx next build", { stdio: "inherit", env: { ...process.env, VERCEL_ENV: "production" } });

const site = JSON.parse(readFileSync(path.join("content", "site.json"), "utf8"));
const switchOn = site.features?.game === true;
const game = JSON.parse(readFileSync(path.join("content", "game.json"), "utf8"));
const facts = Array.isArray(game.facts) ? game.facts : [];
const placeholders = facts.filter((f) => f.placeholder);
const factNeedles = facts.flatMap((f) => [f.text, f.toast].filter(Boolean));
const placeholderNeedles = [
  "Placeholder fact",
  ...placeholders.flatMap((f) => [f.text, f.toast].filter(Boolean)),
];

const root = path.join(".next", "server", "app");
const files = ["index.html", "index.rsc"].map((f) => path.join(root, f));
const problems = [];

for (const file of files) {
  if (!existsSync(file)) {
    problems.push(`${file} is missing`);
    continue;
  }
  const text = readFileSync(file, "utf8");
  for (const needle of placeholderNeedles) {
    if (text.includes(needle)) problems.push(`${file} contains placeholder ${JSON.stringify(needle)}`);
  }
  // Fact sentences must not be in the initial HTML/RSC, even when the game is on.
  for (const needle of factNeedles) {
    if (text.includes(needle)) problems.push(`${file} contains fact text ${JSON.stringify(needle)}`);
  }
  if (switchOn) {
    if (!text.includes('id="play"') && file.endsWith("index.html")) {
      problems.push(`${file} is missing the Play section, but features.game is on`);
    }
    if (text.includes("Preview only")) problems.push(`${file} contains "Preview only" on a flag-on production build`);
  } else {
    for (const needle of ['id="play"', "Insert coin", "Preview only"]) {
      if (text.includes(needle)) problems.push(`${file} contains ${JSON.stringify(needle)} while features.game is off`);
    }
  }
}

const html = existsSync(files[0]) ? readFileSync(files[0], "utf8") : "";
const referenced = [...html.matchAll(/\/_next\/static\/[^"')\s]+\.js/g)].map((m) =>
  path.join(".next", m[0].replace("/_next/", "")),
);
for (const file of referenced) {
  if (!existsSync(file)) continue;
  const text = readFileSync(file, "utf8");
  for (const needle of placeholderNeedles) {
    if (text.includes(needle)) problems.push(`${file} (loaded by the home page) contains placeholder ${JSON.stringify(needle)}`);
  }
  for (const needle of factNeedles) {
    if (text.includes(needle)) problems.push(`${file} (loaded by the home page) contains fact text ${JSON.stringify(needle)}`);
  }
}

const winnerNeedles = [
  "Welcome back, Player 1",
  "Thank you for completing the game",
  "completed%20the%20game",
  "I know Shavit better than LinkedIn does",
  "Hey Shavit, I completed the game",
];
for (const file of files) {
  if (!existsSync(file)) continue;
  const text = readFileSync(file, "utf8");
  for (const needle of winnerNeedles) {
    if (text.includes(needle)) problems.push(`${file} contains winners copy ${JSON.stringify(needle)}`);
  }
}
for (const file of referenced) {
  if (!existsSync(file)) continue;
  const text = readFileSync(file, "utf8");
  for (const needle of winnerNeedles) {
    if (text.includes(needle)) problems.push(`${file} (loaded by the home page) contains winners copy ${JSON.stringify(needle)}`);
  }
}

if (placeholders.length) {
  problems.push(`content/game.json still has ${placeholders.length} placeholder fact(s); production cannot ship them`);
}

if (problems.length) {
  console.error("[game-gating] FAILED\n - " + problems.join("\n - "));
  process.exit(1);
}
const mode = switchOn ? "allows the flag-on Play section and keeps fact sentences out of first-load" : "hides the game";
console.log(`[game-gating] production build ${mode}: ${files.length} payloads and ${referenced.length} first-load scripts checked`);
