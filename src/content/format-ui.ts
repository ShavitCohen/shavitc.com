import { uiStrings } from "@/content/site";

export { formatYears } from "@/content/format-years";

/** Totals come from career data length, not a literal in the UI. */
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
