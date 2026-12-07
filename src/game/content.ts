import "server-only";

import rawGame from "../../content/game.json";
import { careerBranches, features, uiStrings } from "@/content/site";
import { careerLogos, logoSrc } from "@/content/logos";
import { formatLevel } from "@/content/format-ui";
import { formatYears } from "@/content/format-years";
import { parseGameFacts, hasPlaceholders } from "@/game/parse-game";
import { resolveGameGate, type GateResult } from "@/game/gate";
import type { GameContent, GameLevel } from "@/game/types";

export const gameFacts = parseGameFacts(rawGame);

/**
 * Career levels for the run, oldest → newest (Level 01 My6Sense → Level 12 Tikal),
 * keeping the site's own level numbers and tags. The Career section on the page
 * shows the same list newest first.
 */
export const gameLevels: GameLevel[] = careerBranches.map((branch, index) => {
  const parts = [formatLevel(index + 1)];
  const years = formatYears(branch.years);
  if (branch.current) parts.push(uiStrings.nowLabel);
  else if (years) parts.push(years);
  if (branch.viaTikal) parts.push(uiStrings.viaTikalLabel);
  const mark = careerLogos[branch.id];
  return {
    level: index + 1,
    id: branch.id,
    org: branch.org,
    tag: parts.join(" · "),
    logo: mark ? { src: logoSrc(mark), width: mark.width, height: mark.height } : undefined,
  };
});

export const gameContent: GameContent = { facts: gameFacts, levels: gameLevels };

export function gameGate(): GateResult {
  return resolveGameGate({
    switchOn: features.game,
    vercelEnv: process.env.VERCEL_ENV,
    hasPlaceholderFacts: hasPlaceholders(gameFacts),
  });
}
