/** Years use an en dash. Undated entries omit the field entirely. */
export function formatYears(years?: {
  from: number;
  to?: number;
}): string | undefined {
  if (!years) return undefined;
  if (years.to === undefined) return String(years.from);
  return `${years.from}–${years.to}`;
}
