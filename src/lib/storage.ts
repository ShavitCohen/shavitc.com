export const MERGED_STORAGE_KEY = "shavitc:merged:v1";

type Listener = () => void;
const listeners = new Set<Listener>();

function emit() {
  for (const listener of listeners) listener();
}

export function subscribeMerged(listener: Listener): () => void {
  listeners.add(listener);
  if (typeof window !== "undefined") {
    window.addEventListener("storage", listener);
  }
  return () => {
    listeners.delete(listener);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", listener);
    }
  };
}

export function readMergedIds(validIds: ReadonlySet<string>): string[] {
  try {
    const raw = window.localStorage.getItem(MERGED_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (id): id is string => typeof id === "string" && validIds.has(id),
    );
  } catch {
    return [];
  }
}

export function snapshotMerged(validIds: ReadonlySet<string>): string {
  if (typeof window === "undefined") return "[]";
  return JSON.stringify(readMergedIds(validIds));
}

export function writeMergedIds(ids: readonly string[]): void {
  try {
    if (ids.length === 0) {
      window.localStorage.removeItem(MERGED_STORAGE_KEY);
    } else {
      window.localStorage.setItem(MERGED_STORAGE_KEY, JSON.stringify([...ids]));
    }
  } catch {
    // Safari private mode and disabled storage must not break the page.
  }
  emit();
}

export function clearMergedIds(): void {
  writeMergedIds([]);
}
