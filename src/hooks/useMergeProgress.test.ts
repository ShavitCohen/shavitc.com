/**
 * @vitest-environment jsdom
 */
import { act, renderHook } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { MERGED_STORAGE_KEY } from "@/lib/storage";
import { useMergeProgress } from "@/hooks/useMergeProgress";

const IDS = ["my6sense", "fortscale", "hp-sitescope"] as const;

afterEach(() => {
  window.localStorage.clear();
});

test("merges an id, never decrements, and persists to localStorage", () => {
  const { result } = renderHook(() => useMergeProgress(IDS));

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
  const { result } = renderHook(() => useMergeProgress(IDS));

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

  const { result } = renderHook(() => useMergeProgress(IDS));

  expect(result.current.merged).toEqual(new Set(["my6sense", "fortscale"]));
  expect(result.current.isMerged("my6sense")).toBe(true);
  expect(result.current.nextUnmergedId()).toBe("hp-sitescope");
});

test("ignores unreadable storage instead of throwing", () => {
  const original = window.localStorage.getItem;
  window.localStorage.getItem = () => {
    throw new Error("blocked");
  };

  const { result } = renderHook(() => useMergeProgress(IDS));
  expect(result.current.merged.size).toBe(0);

  window.localStorage.getItem = original;

  act(() => {
    result.current.merge("my6sense");
  });
  expect(result.current.isMerged("my6sense")).toBe(true);
});

test("nextUnmergedId walks forward from a given id", () => {
  const { result } = renderHook(() => useMergeProgress(IDS));
  act(() => {
    result.current.merge("fortscale");
  });
  expect(result.current.nextUnmergedId("my6sense")).toBe("hp-sitescope");
  expect(result.current.nextUnmergedId("hp-sitescope")).toBe("my6sense");
});
