/**
 * Player 1 mode (all 12 facts collected). Kept in localStorage across visits.
 * Storage can be blocked; then the state lives in memory for the page view only.
 */
export const WINNER_KEY = "shavitc:game-winner";
export const WINNER_EVENT = "shavitc-winner-change";
export const JUST_WON_KEY = "shavitc:just-won";

let justWonMem = false;

/** Mark a live win so the winners band can scroll into view even if the overlay has already closed. */
export function markJustWon() {
  justWonMem = true;
  try {
    if (typeof sessionStorage !== "undefined") sessionStorage.setItem(JUST_WON_KEY, "1");
  } catch {
    // Memory flag is enough for this page view.
  }
}

export function peekJustWon(): boolean {
  if (justWonMem) return true;
  try {
    return typeof sessionStorage !== "undefined" && sessionStorage.getItem(JUST_WON_KEY) === "1";
  } catch {
    return false;
  }
}

export function consumeJustWon(): boolean {
  const flagged = peekJustWon();
  justWonMem = false;
  try {
    if (typeof sessionStorage !== "undefined") sessionStorage.removeItem(JUST_WON_KEY);
  } catch {
    // Ignore.
  }
  return flagged;
}

export type WinnerState = {
  v: 1;
  /** Run time in seconds when all 12 facts were first completed. */
  time: number;
  completedAt: string;
  /** Optional name typed on the share card. */
  name?: string;
};

export type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

function safeStorage(): StorageLike | undefined {
  try {
    return typeof localStorage === "undefined" ? undefined : localStorage;
  } catch {
    return undefined;
  }
}

function emit() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(WINNER_EVENT));
}

function parse(raw: string | null | undefined): WinnerState | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    const o = parsed as Record<string, unknown>;
    if (o.v !== 1 || typeof o.time !== "number" || !Number.isFinite(o.time) || typeof o.completedAt !== "string") {
      return null;
    }
    const state: WinnerState = { v: 1, time: o.time, completedAt: o.completedAt };
    if (typeof o.name === "string" && o.name.trim()) state.name = o.name.trim().slice(0, 48);
    return state;
  } catch {
    return null;
  }
}

export function readWinner(storage: StorageLike | undefined = safeStorage()): WinnerState | null {
  try {
    return parse(storage?.getItem(WINNER_KEY));
  } catch {
    return null;
  }
}

export function saveWinner(state: WinnerState, storage: StorageLike | undefined = safeStorage()): WinnerState {
  const next: WinnerState = { v: 1, time: state.time, completedAt: state.completedAt };
  if (state.name?.trim()) next.name = state.name.trim().slice(0, 48);
  try {
    storage?.setItem(WINNER_KEY, JSON.stringify(next));
  } catch {
    // In-memory only for this view; still notify listeners.
  }
  applyWinnerDocumentState(next);
  emit();
  return next;
}

export function clearWinner(storage: StorageLike | undefined = safeStorage()): void {
  try {
    storage?.removeItem(WINNER_KEY);
  } catch {
    // Ignore.
  }
  applyWinnerDocumentState(null);
  emit();
}

export function formatRunTime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const mm = String(Math.floor(s / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}

/** Sync the pre-paint document flags used to hide the locked 0/12 play entry. */
export function applyWinnerDocumentState(winner: WinnerState | null) {
  if (typeof document === "undefined") return;
  const html = document.documentElement;
  if (!winner) {
    html.removeAttribute("data-winner");
    html.removeAttribute("data-winner-time");
    html.style.removeProperty("--winner-time");
    return;
  }
  html.setAttribute("data-winner", "on");
  const time = formatRunTime(winner.time);
  html.setAttribute("data-winner-time", time);
  html.style.setProperty("--winner-time", JSON.stringify(` · ${time}`));
}
