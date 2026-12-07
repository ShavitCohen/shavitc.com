/** Number of fact slots in Player 1 Run. Keep this module free of fact sentences. */
export const FACT_SLOT_COUNT = 12;

export function padSlot(n: number): string {
  return String(n).padStart(2, "0");
}
