import type { GameLevel } from "@/game/types";

export function padLevel(n: number): string {
  return String(n).padStart(2, "0");
}

/** Marks that are a symbol only — the artwork does not contain a readable name. */
export const SYMBOL_LOGO_IDS: ReadonlySet<string> = new Set(["hp-sitescope"]);

/** Short name drawn under a symbol mark, or null for wordmarks. */
export function symbolLogoName(id: string): string | null {
  if (id === "hp-sitescope") return "HP";
  return null;
}

export type CheckpointFlagLabel = {
  text: string;
  logoId: string | null;
  /** Small caption under a symbol logo (e.g. HP). */
  nameUnderLogo: string | null;
};

/**
 * Caption and optional logo for a level flag.
 * The named company is the next level (or the last one at the finish line).
 * When that logo is ready, the company name is omitted from the main caption —
 * the mark stands in for it, except for a short name under a pure symbol.
 */
export function checkpointFlagLabel(args: {
  cue: boolean;
  next?: GameLevel;
  previous?: GameLevel;
  logoReady: (id: string) => boolean;
}): CheckpointFlagLabel {
  const named = args.next ?? args.previous;
  const logoId = named && args.logoReady(named.id) ? named.id : null;
  const nameUnderLogo = logoId ? symbolLogoName(logoId) : null;
  if (args.cue) return { text: "Checkpoint", logoId, nameUnderLogo };
  if (args.next) {
    const base = `Next · Level ${padLevel(args.next.level)}`;
    return { text: logoId ? base : `${base} · ${args.next.org}`, logoId, nameUnderLogo };
  }
  return { text: "Finish line", logoId, nameUnderLogo };
}

/** Plate height and max width, in canvas pixels, from the flag/world scale. */
export const PLATE_MIN_CSS = 32;

export function checkpointPlateSize(scale: number, dpr: number, flagH: number): { height: number; maxWidth: number } {
  const device = Math.max(1, dpr);
  const height = Math.max(Math.round(PLATE_MIN_CSS * device), Math.round(flagH * scale * 0.7));
  const maxWidth = Math.max(Math.round(200 * device), Math.round(height * 4));
  return { height, maxWidth };
}
