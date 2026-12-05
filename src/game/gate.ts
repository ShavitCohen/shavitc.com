/**
 * Feature gating for Player 1 Run.
 *
 * - `features.game` (content/site.json) is the real switch.
 * - On production builds (VERCEL_ENV=production, which serves shavitc.com) the
 *   game is hidden while the switch is off, and also while any fact is still a
 *   placeholder, even if the switch is on. Placeholder facts can never appear
 *   on the production domain. When the switch is on and facts are real, the
 *   Play section is shown the same as on preview.
 * - On non-production builds, if the switch is off, the Play section and the
 *   game are still shown by default, with a "Preview only" note. `?game=1` is
 *   no longer required.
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
  /** Render the Play section + overlay shell. */
  render: boolean;
  /** True when this is a non-production preview of a switch that is off (or of placeholder facts). A "Preview only" note is shown; no query parameter is required. */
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
  // Switch off: hidden on production; shown by default on preview and local.
  if (!prod) return { render: true, previewOnly: true };
  return { render: false, previewOnly: false };
}

/** Kept so a bookmarked `?game=1` still means "show the game"; it is no longer required. */
export function previewRequested(search: string): boolean {
  return new URLSearchParams(search).get(PREVIEW_PARAM) === "1";
}
