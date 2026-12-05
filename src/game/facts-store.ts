/**
 * Collected facts and best distance, kept in localStorage across runs.
 * Storage can be blocked (private mode, disabled cookies); then progress
 * lives in memory for the page view only.
 */
export const FACTS_KEY = "shavitc:game-facts";
export const BEST_KEY = "shavitc:game-best";
export const SOUND_KEY = "shavitc:game-sound";

export type StorageLike = Pick<Storage, "getItem" | "setItem">;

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
    this.load();
  }

  private load() {
    try {
      const raw = this.storage?.getItem(FACTS_KEY);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          for (const id of parsed) if (typeof id === "string" && this.validIds.has(id)) this.collected.add(id);
        }
      }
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

  /** Returns true if this fact was newly collected. */
  collect(id: string): boolean {
    if (!this.validIds.has(id) || this.collected.has(id)) return false;
    this.collected.add(id);
    this.save(FACTS_KEY, JSON.stringify([...this.collected]));
    return true;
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
