/**
 * Feature gating for Player 1 Run.
 *
 * - `features.game` (content/site.json) is the real switch, OFF by default.
 * - While it is off, `?game=1` shows the game ONLY on non-production builds:
 *   Vercel preview deployments and local dev. On production builds
 *   (VERCEL_ENV=production, which serves shavitc.com) the query is ignored,
 *   so placeholder facts can never appear on the production domain.
 * - Even when the switch is on, if any fact is still a placeholder the game is
 *   hidden on production builds.
 */
export type GateInput = {
  /** content/site.json → features.game */
  switchOn: boolean;
  /** VERCEL_ENV at build time: "production" | "preview" | "development" | undefined (local). */
  vercelEnv: string | undefined;
  /** True if content/game.json still contains placeholder facts. */
  hasPlaceholderFacts: boolean;
};

export type GateResult = {
  /** Render the Play section + overlay shell (content is decided client-side when previewOnly). */
  render: boolean;
  /** True when the section is rendered but must be revealed by ?game=1 in the browser. */
  previewOnly: boolean;
};

export const PREVIEW_PARAM = "game";

export function isProductionBuild(vercelEnv: string | undefined): boolean {
  return vercelEnv === "production";
}

export function resolveGameGate({ switchOn, vercelEnv, hasPlaceholderFacts }: GateInput): GateResult {
  const prod = isProductionBuild(vercelEnv);
  if (prod && hasPlaceholderFacts) return { render: false, previewOnly: false };
  if (switchOn) return { render: true, previewOnly: false };
  if (!prod) return { render: true, previewOnly: true };
  return { render: false, previewOnly: false };
}

/** Browser check for the preview override. Only called when previewOnly is true. */
export function previewRequested(search: string): boolean {
  return new URLSearchParams(search).get(PREVIEW_PARAM) === "1";
}
