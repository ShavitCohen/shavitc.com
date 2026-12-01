/**
 * Game strings, approved as drafted (orchestrator decision 5).
 * The "{n} of 12" totals in the formatted helpers come from the
 * career data length, not a hard-coded literal in the UI.
 */
export const uiStrings = {
  mergeHintPointer: "Click to merge",
  mergeHintTouch: "Tap to merge",
  mergeRoles: ["Developer", "Reviewer", "QA"] as const,
  mergeCounter: "{n} of {total} merged",
  mergeComplete: "All merged",
  mergeKeyboardHint: "J and K to move, M to merge",
  mergeLiveMerged: "Merged {org}. {n} of {total}.",
  mergeLiveComplete: "All {total} merged.",
  mergeReset: "Reset merges",
} as const;

export function formatMergeCounter(n: number, total: number): string {
  return uiStrings.mergeCounter
    .replace("{n}", String(n))
    .replace("{total}", String(total));
}

export function formatLiveMerged(
  org: string,
  n: number,
  total: number,
): string {
  return uiStrings.mergeLiveMerged
    .replace("{org}", org)
    .replace("{n}", String(n))
    .replace("{total}", String(total));
}

export function formatLiveComplete(total: number): string {
  return uiStrings.mergeLiveComplete.replace("{total}", String(total));
}
