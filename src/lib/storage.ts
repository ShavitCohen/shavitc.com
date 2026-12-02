export const MERGED_STORAGE_KEY = "shavitc:merged:v1";

type Listener = () => void;
const listeners = new Set<Listener>();

/** Live snapshot. When storage is blocked, this is the only copy. */
let memory: string[] | undefined;

export function resetMergedMemory(): void {
  memory = undefined;
}

function emit() {
  for (const listener of listeners) listener();
}

function readFromStorage(validIds: ReadonlySet<string>): string[] {
  const raw = window.localStorage.getItem(MERGED_STORAGE_KEY);
  if (!raw) return [];
  const parsed: unknown = JSON.parse(raw);
  if (!Array.isArray(parsed)) return [];
  return parsed.filter(
    (id): id is string => typeof id === "string" && validIds.has(id),
  );
}

export function subscribeMerged(listener: Listener): () => void {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === MERGED_STORAGE_KEY || event.key === null) {
      memory = undefined;
      listener();
    }
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", onStorage);
  }
  return () => {
    listeners.delete(listener);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", onStorage);
    }
  };
}

export function readMergedIds(validIds: ReadonlySet<string>): string[] {
  if (typeof window === "undefined") return [];
  if (memory === undefined) {
    try {
      memory = readFromStorage(validIds);
    } catch {
      memory = [];
    }
  }
  return memory.filter((id) => validIds.has(id));
}

export function snapshotMerged(validIds: ReadonlySet<string>): string {
  if (typeof window === "undefined") return "[]";
  return JSON.stringify(readMergedIds(validIds));
}

export function writeMergedIds(ids: readonly string[]): void {
  memory = [...ids];
  try {
    if (ids.length === 0) {
      window.localStorage.removeItem(MERGED_STORAGE_KEY);
    } else {
      window.localStorage.setItem(MERGED_STORAGE_KEY, JSON.stringify([...ids]));
    }
  } catch {
    // Safari private mode and disabled storage: keep the in-memory set.
  }
  emit();
}

export function clearMergedIds(): void {
  writeMergedIds([]);
}
