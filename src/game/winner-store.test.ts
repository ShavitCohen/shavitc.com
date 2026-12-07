import { afterEach, describe, expect, test, vi } from "vitest";
import {
  WINNER_KEY,
  applyWinnerDocumentState,
  clearWinner,
  consumeJustWon,
  formatRunTime,
  markJustWon,
  peekJustWon,
  readWinner,
  saveWinner,
  type StorageLike,
} from "@/game/winner-store";
import { WINNER_SCRIPT } from "@/lib/winner-script";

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

function stubDocument() {
  const attrs: Record<string, string | undefined> = {};
  const styleProps: Record<string, string> = {};
  const html = {
    setAttribute: (k: string, v: string) => {
      attrs[k] = v;
    },
    removeAttribute: (k: string) => {
      delete attrs[k];
    },
    getAttribute: (k: string) => attrs[k] ?? null,
    style: {
      setProperty: (k: string, v: string) => {
        styleProps[k] = v;
      },
      removeProperty: (k: string) => {
        delete styleProps[k];
      },
      getPropertyValue: (k: string) => styleProps[k] ?? "",
    },
  };
  vi.stubGlobal("document", { documentElement: html });
  return html;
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

  test("applyWinnerDocumentState sets and clears the pre-paint flags", () => {
    const html = stubDocument();
    applyWinnerDocumentState({ v: 1, time: 83, completedAt: "2026-12-05T15:00:00.000Z" });
    expect(html.getAttribute("data-winner")).toBe("on");
    expect(html.getAttribute("data-winner-time")).toBe("01:23");
    expect(html.style.getPropertyValue("--winner-time")).toBe(JSON.stringify(" · 01:23"));
    applyWinnerDocumentState(null);
    expect(html.getAttribute("data-winner")).toBeNull();
    expect(html.getAttribute("data-winner-time")).toBeNull();
    expect(html.style.getPropertyValue("--winner-time")).toBe("");
  });

  test("saveWinner and clearWinner sync the document flags", () => {
    const html = stubDocument();
    const storage = mem();
    saveWinner({ v: 1, time: 9, completedAt: "2026-12-05T15:00:00.000Z" }, storage);
    expect(html.getAttribute("data-winner")).toBe("on");
    expect(html.getAttribute("data-winner-time")).toBe("00:09");
    clearWinner(storage);
    expect(html.getAttribute("data-winner")).toBeNull();
  });

  test("the pre-paint script marks a saved winner and ignores corrupt data", () => {
    const html = stubDocument();
    const storage = mem();
    storage.setItem(WINNER_KEY, JSON.stringify({ v: 1, time: 83, completedAt: "2026-12-05T15:00:00.000Z" }));
    vi.stubGlobal("localStorage", storage);
    // eslint-disable-next-line no-new-func
    new Function(WINNER_SCRIPT)();
    expect(html.getAttribute("data-winner")).toBe("on");
    expect(html.getAttribute("data-winner-time")).toBe("01:23");
    expect(html.style.getPropertyValue("--winner-time")).toBe(JSON.stringify(" · 01:23"));

    html.removeAttribute("data-winner");
    html.removeAttribute("data-winner-time");
    storage.setItem(WINNER_KEY, "{not json");
    new Function(WINNER_SCRIPT)();
    expect(html.getAttribute("data-winner")).toBeNull();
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

