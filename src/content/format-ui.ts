import { uiStrings } from "@/content/site";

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

/** Years use an en dash. Undated entries omit the field entirely. */
export function formatYears(years?: {
  from: number;
  to?: number;
}): string | undefined {
  if (!years) return undefined;
  if (years.to === undefined) return String(years.from);
  return `${years.from}–${years.to}`;
}
