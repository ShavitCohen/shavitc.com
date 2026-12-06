import { afterEach, describe, expect, test, vi } from "vitest";
import {
  WINNER_KEY,
  clearWinner,
  consumeJustWon,
  formatRunTime,
  markJustWon,
  peekJustWon,
  readWinner,
  saveWinner,
  type StorageLike,
} from "@/game/winner-store";

function mem(): StorageLike & { store: Record<string, string> } {
  const store: Record<string, string> = {};
  return {
    store,
    getItem: (k) => (k in store ? store[k] : null),
    setItem: (k, v) => {
      store[k] = v;
    },
    removeItem: (k) => {
      delete store[k];
    },
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
  consumeJustWon();
});

describe("winner store", () => {
  test("round-trips a winning run and ignores corrupt data", () => {
    const storage = mem();
    expect(readWinner(storage)).toBeNull();
    const saved = saveWinner({ v: 1, time: 83.7, completedAt: "2026-12-05T15:00:00.000Z", name: "  Ada  " }, storage);
    expect(saved.name).toBe("Ada");
    expect(readWinner(storage)?.time).toBe(83.7);
    expect(storage.store[WINNER_KEY]).toContain('"v":1');
    storage.setItem(WINNER_KEY, "not-json");
    expect(readWinner(storage)).toBeNull();
  });

  test("clearWinner removes the flag", () => {
    const storage = mem();
    saveWinner({ v: 1, time: 10, completedAt: "2026-12-05T15:00:00.000Z" }, storage);
    expect(readWinner(storage)).not.toBeNull();
    clearWinner(storage);
    expect(readWinner(storage)).toBeNull();
    expect(storage.store[WINNER_KEY]).toBeUndefined();
  });

  test("formatRunTime is mm:ss", () => {
    expect(formatRunTime(0)).toBe("00:00");
    expect(formatRunTime(83.9)).toBe("01:23");
    expect(formatRunTime(9)).toBe("00:09");
  });
});

  test("a just-won flag can be set, peeked and consumed once", () => {
    expect(peekJustWon()).toBe(false);
    markJustWon();
    expect(peekJustWon()).toBe(true);
    expect(consumeJustWon()).toBe(true);
    expect(peekJustWon()).toBe(false);
    expect(consumeJustWon()).toBe(false);
  });

