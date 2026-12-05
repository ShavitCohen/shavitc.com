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
    removeItem: (k) => {
      delete data[k];
    },
  };
}

const IDS = ["fact-01", "fact-02", "fact-03"];

describe("FactsStore", () => {
  test("collects a fact once in this run and does not persist it", () => {
    const s = memoryStorage();
    const store = new FactsStore(IDS, s);
    expect(store.collect("fact-02")).toBe(true);
    expect(store.collect("fact-02")).toBe(false);
    expect(store.count()).toBe(1);
    expect(s.data[FACTS_KEY]).toBeUndefined();
  });

  test("a new run and a new store start at 0 facts; leftover storage is dropped", () => {
    const s = memoryStorage({ [FACTS_KEY]: JSON.stringify(["fact-01", "fact-02"]) });
    const first = new FactsStore(IDS, s);
    expect(first.count()).toBe(0);
    expect(s.data[FACTS_KEY]).toBeUndefined();
    expect(first.collect("fact-01")).toBe(true);
    first.resetRun();
    expect(first.count()).toBe(0);
    expect(first.has("fact-01")).toBe(false);
    expect(new FactsStore(IDS, s).count()).toBe(0);
  });

  test("ignores unknown ids", () => {
    const store = new FactsStore(IDS, memoryStorage());
    expect(store.collect("nope")).toBe(false);
    expect(store.count()).toBe(0);
  });

  test("works without storage", () => {
    const store = new FactsStore(IDS, undefined);
    expect(store.collect("fact-03")).toBe(true);
    expect(store.count()).toBe(1);
    store.resetRun();
    expect(store.count()).toBe(0);
  });

  test("records best distance only when beaten, and best survives a new run", () => {
    const s = memoryStorage();
    const store = new FactsStore(IDS, s);
    expect(store.recordDistance(120.7)).toBe(true);
    expect(store.recordDistance(100)).toBe(false);
    expect(store.getBest()).toBe(120);
    expect(s.data[BEST_KEY]).toBe("120");
    store.collect("fact-01");
    store.resetRun();
    expect(store.count()).toBe(0);
    expect(store.getBest()).toBe(120);
    expect(new FactsStore(IDS, s).getBest()).toBe(120);
  });
});

  test("restoreRun keeps checkpoint facts and drops later ones", () => {
    const store = new FactsStore(IDS, memoryStorage());
    store.collect("fact-01");
    store.collect("fact-02");
    store.restoreRun(["fact-01"]);
    expect(store.collectedIds()).toEqual(["fact-01"]);
    expect(store.has("fact-02")).toBe(false);
  });
