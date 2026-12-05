/**
 * Facts collected in the current run (in memory only) and best distance
 * (kept in localStorage across runs). A new run always starts at 0/12 facts.
 * Storage can be blocked; then best distance lives in memory for the page view.
 */
export const FACTS_KEY = "shavitc:game-facts";
export const BEST_KEY = "shavitc:game-best";
export const SOUND_KEY = "shavitc:game-sound";

export type StorageLike = Pick<Storage, "getItem" | "setItem"> & Partial<Pick<Storage, "removeItem">>;

function safeStorage(): StorageLike | undefined {
  try {
    return typeof localStorage === "undefined" ? undefined : localStorage;
  } catch {
    return undefined;
  }
}

export class FactsStore {
  private collected = new Set<string>();
  private best = 0;
  private readonly storage: StorageLike | undefined;
  private readonly validIds: Set<string>;

  constructor(factIds: readonly string[], storage: StorageLike | undefined = safeStorage()) {
    this.storage = storage;
    this.validIds = new Set(factIds);
    this.loadBest();
    // Drop any pre-per-run accumulation so a later reader cannot revive it.
    try {
      this.storage?.removeItem?.(FACTS_KEY);
    } catch {
      // Ignore.
    }
  }

  private loadBest() {
    try {
      const best = Number(this.storage?.getItem(BEST_KEY));
      if (Number.isFinite(best) && best > 0) this.best = Math.floor(best);
    } catch {
      // Corrupt or blocked storage: start empty.
    }
  }

  private save(key: string, value: string) {
    try {
      this.storage?.setItem(key, value);
    } catch {
      // In-memory only.
    }
  }

  /** Returns true if this fact was newly collected in the current run. */
  collect(id: string): boolean {
    if (!this.validIds.has(id) || this.collected.has(id)) return false;
    this.collected.add(id);
    return true;
  }

  /** Start a new run at 0 collected. Best distance is left as-is. */
  resetRun(): void {
    this.collected.clear();
  }

  /** Restore the facts held at a checkpoint (drops anything collected after it). */
  restoreRun(ids: readonly string[]): void {
    this.collected.clear();
    for (const id of ids) if (this.validIds.has(id)) this.collected.add(id);
  }

  has(id: string): boolean {
    return this.collected.has(id);
  }

  count(): number {
    return this.collected.size;
  }

  collectedIds(): string[] {
    return [...this.validIds].filter((id) => this.collected.has(id));
  }

  getBest(): number {
    return this.best;
  }

  /** Returns true if the distance is a new best. */
  recordDistance(distance: number): boolean {
    const d = Math.floor(distance);
    if (!(d > this.best)) return false;
    this.best = d;
    this.save(BEST_KEY, String(d));
    return true;
  }
}

export function soundEnabled(storage: StorageLike | undefined = safeStorage()): boolean {
  try {
    return storage?.getItem(SOUND_KEY) === "on";
  } catch {
    return false;
  }
}

export function setSoundEnabled(on: boolean, storage: StorageLike | undefined = safeStorage()): void {
  try {
    storage?.setItem(SOUND_KEY, on ? "on" : "off");
  } catch {
    // Ignore.
  }
}
