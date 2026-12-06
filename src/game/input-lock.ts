/** After a fact panel is dismissed, ignore jump input this long so the same press cannot jump. The run itself resumes at once. */
export const FACT_CARD_GRACE_MS = 200;

/** After resume from a fact panel, ignore obstacle hits this long so a nearby obstacle cannot end the run before the player can react. */
export const FACT_RESUME_INVULN_MS = 500;

/** After game over, ignore restart input for this long so a jump spam cannot clear the end screen. */
export const END_INPUT_LOCK_MS = 600;

export function inputLocked(now: number, until: number): boolean {
  return until > 0 && now < until;
}

/** How long the hit shake and flash play before the end screen covers the stage. */
export const HIT_BEAT_MS = 360;
