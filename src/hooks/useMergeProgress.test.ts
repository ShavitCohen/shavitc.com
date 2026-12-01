/**
 * @vitest-environment jsdom
 */
import { act, renderHook } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { MERGED_STORAGE_KEY, resetMergedMemory } from "@/lib/storage";
import { useMergeProgress } from "@/hooks/useMergeProgress";

const IDS = ["my6sense", "fortscale", "hp-sitescope"] as const;
const OPTIONS = {
  orgById: {
    my6sense: "My6Sense",
    fortscale: "Fortscale",
    "hp-sitescope": "HP SiteScope",
  },
  liveMerged: "Merged {org}. {n} of {total}.",
  liveComplete: "All {total} merged.",
};

afterEach(() => {
  resetMergedMemory();
  window.localStorage.clear();
});

function renderProgress() {
  return renderHook(() => useMergeProgress(IDS, OPTIONS));
}

test("merges an id, never decrements, and persists to localStorage", () => {
  const { result } = renderProgress();

  act(() => {
    result.current.merge("my6sense");
    result.current.merge("my6sense");
  });

  expect(result.current.merged).toEqual(new Set(["my6sense"]));
  expect(result.current.complete).toBe(false);
  expect(JSON.parse(window.localStorage.getItem(MERGED_STORAGE_KEY) ?? "[]")).toEqual(
    ["my6sense"],
  );

  act(() => {
    result.current.merge("fortscale");
    result.current.merge("hp-sitescope");
  });

  expect(result.current.complete).toBe(true);
  expect(result.current.merged.size).toBe(3);
  expect(result.current.announcement).toMatch(/All 3 merged/);
});

test("reset clears progress and storage", () => {
  const { result } = renderProgress();

  act(() => {
    result.current.merge("my6sense");
    result.current.reset();
  });

  expect(result.current.merged.size).toBe(0);
  expect(window.localStorage.getItem(MERGED_STORAGE_KEY)).toBeNull();
  expect(result.current.announcement).toBe("");
});

test("rehydrates only valid stored ids", () => {
  window.localStorage.setItem(
    MERGED_STORAGE_KEY,
    JSON.stringify(["my6sense", "nope", 12, "fortscale"]),
  );

  const { result } = renderProgress();

  expect(result.current.merged).toEqual(new Set(["my6sense", "fortscale"]));
  expect(result.current.isMerged("my6sense")).toBe(true);
  expect(result.current.nextUnmergedId()).toBe("hp-sitescope");
});

test("ignores unreadable storage instead of throwing", () => {
  const original = window.localStorage.getItem;
  window.localStorage.getItem = () => {
    throw new Error("blocked");
  };

  const { result } = renderProgress();
  expect(result.current.merged.size).toBe(0);

  window.localStorage.getItem = original;

  act(() => {
    result.current.merge("my6sense");
  });
  expect(result.current.isMerged("my6sense")).toBe(true);
});

test("merges in memory when storage is blocked", () => {
  const store = window.localStorage;
  const original = {
    getItem: store.getItem.bind(store),
    setItem: store.setItem.bind(store),
    removeItem: store.removeItem.bind(store),
  };
  const blocked = () => {
    throw new Error("blocked");
  };
  store.getItem = blocked;
  store.setItem = blocked;
  store.removeItem = blocked;

  try {
    const { result } = renderProgress();
    expect(result.current.merged.size).toBe(0);

    act(() => {
      result.current.merge("my6sense");
      result.current.merge("fortscale");
    });

    expect(result.current.merged).toEqual(new Set(["my6sense", "fortscale"]));
    expect(result.current.isMerged("my6sense")).toBe(true);
    expect(result.current.announcement).toMatch(/Fortscale/);
    expect(result.current.nextUnmergedId()).toBe("hp-sitescope");

    act(() => {
      result.current.reset();
    });
    expect(result.current.merged.size).toBe(0);
  } finally {
    store.getItem = original.getItem;
    store.setItem = original.setItem;
    store.removeItem = original.removeItem;
  }
});

test("nextUnmergedId walks forward from a given id", () => {
  const { result } = renderProgress();
  act(() => {
    result.current.merge("fortscale");
  });
  expect(result.current.nextUnmergedId("my6sense")).toBe("hp-sitescope");
  expect(result.current.nextUnmergedId("hp-sitescope")).toBe("my6sense");
});
