/** After a fact card is dismissed, keep the run frozen this long so the same press cannot jump. */
export const FACT_CARD_GRACE_MS = 400;

/** After game over, ignore restart input for this long so a jump spam cannot clear the end screen. */
export const END_INPUT_LOCK_MS = 600;

export function inputLocked(now: number, until: number): boolean {
  return until > 0 && now < until;
}

/** How long the hit shake and flash play before the end screen covers the stage. */
export const HIT_BEAT_MS = 360;
