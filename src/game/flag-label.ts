import type { GameLevel } from "@/game/types";

export function padLevel(n: number): string {
  return String(n).padStart(2, "0");
}

/**
 * Caption and optional logo for a level flag.
 * The named company is the next level (or the last one at the finish line).
 * When that logo is ready, the company name is omitted — the mark stands in for it.
 */
export function checkpointFlagLabel(args: {
  cue: boolean;
  next?: GameLevel;
  previous?: GameLevel;
  logoReady: (id: string) => boolean;
}): { text: string; logoId: string | null } {
  const named = args.next ?? args.previous;
  const logoId = named && args.logoReady(named.id) ? named.id : null;
  if (args.cue) return { text: "Checkpoint", logoId };
  if (args.next) {
    const base = `Next · Level ${padLevel(args.next.level)}`;
    return { text: logoId ? base : `${base} · ${args.next.org}`, logoId };
  }
  return { text: "Finish line", logoId };
}
