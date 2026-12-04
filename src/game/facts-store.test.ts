import { describe, expect, test } from "vitest";
import { BEST_KEY, FACTS_KEY, FactsStore, type StorageLike } from "@/game/facts-store";

function memoryStorage(initial: Record<string, string> = {}): StorageLike & { data: Record<string, string> } {
  const data = { ...initial };
  return {
    data,
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => {
      data[k] = v;
    },
  };
}

const IDS = ["fact-01", "fact-02", "fact-03"];

describe("FactsStore", () => {
  test("collects a fact once and persists it", () => {
    const s = memoryStorage();
    const store = new FactsStore(IDS, s);
    expect(store.collect("fact-02")).toBe(true);
    expect(store.collect("fact-02")).toBe(false);
    expect(store.count()).toBe(1);
    expect(JSON.parse(s.data[FACTS_KEY])).toEqual(["fact-02"]);
  });

  test("facts carry over between runs (new store reads saved ids)", () => {
    const s = memoryStorage();
    new FactsStore(IDS, s).collect("fact-01");
    const next = new FactsStore(IDS, s);
    expect(next.has("fact-01")).toBe(true);
  });

  test("ignores unknown or removed fact ids and corrupt data", () => {
    const s = memoryStorage({ [FACTS_KEY]: JSON.stringify(["fact-01", "gone", 3]) });
    expect(new FactsStore(IDS, s).collectedIds()).toEqual(["fact-01"]);
    const bad = memoryStorage({ [FACTS_KEY]: "{not json" });
    expect(new FactsStore(IDS, bad).count()).toBe(0);
    expect(new FactsStore(IDS, s).collect("nope")).toBe(false);
  });

  test("works without storage", () => {
    const store = new FactsStore(IDS, undefined);
    expect(store.collect("fact-03")).toBe(true);
    expect(store.count()).toBe(1);
  });

  test("records best distance only when beaten", () => {
    const s = memoryStorage();
    const store = new FactsStore(IDS, s);
    expect(store.recordDistance(120.7)).toBe(true);
    expect(store.recordDistance(100)).toBe(false);
    expect(store.getBest()).toBe(120);
    expect(s.data[BEST_KEY]).toBe("120");
  });
});
