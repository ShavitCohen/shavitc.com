import type { GameLevel } from "@/game/types";

/**
 * Fallback if `document` is missing (unit tests). Keep in sync with
 * `--logo-filter` in src/app/theme.css; at runtime we read the token.
 */
export const GAME_LOGO_FILTER_FALLBACK = "grayscale(1) contrast(1.15) brightness(0) invert(1)";

function readLogoFilter(): string {
  if (typeof document === "undefined" || typeof getComputedStyle === "undefined") {
    return GAME_LOGO_FILTER_FALLBACK;
  }
  const value = getComputedStyle(document.documentElement).getPropertyValue("--logo-filter").trim();
  return value || GAME_LOGO_FILTER_FALLBACK;
}

let logoFilter = GAME_LOGO_FILTER_FALLBACK;

const PLATE_SCALE = 2;

type Slot = {
  status: "loading" | "ready" | "error";
  plate?: HTMLCanvasElement;
};

const cache = new Map<string, Slot>();
const listeners = new Set<() => void>();

function notify(): void {
  for (const listener of listeners) listener();
}

function makePlate(img: HTMLImageElement): HTMLCanvasElement | null {
  const sw = img.naturalWidth || img.width;
  const sh = img.naturalHeight || img.height;
  if (sw < 1 || sh < 1) return null;
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(sw * PLATE_SCALE));
  canvas.height = Math.max(1, Math.round(sh * PLATE_SCALE));
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.filter = logoFilter;
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas;
}

function loadOne(id: string, src: string): void {
  if (cache.has(id) || typeof Image === "undefined") return;
  const slot: Slot = { status: "loading" };
  cache.set(id, slot);
  const img = new Image();
  img.decoding = "async";
  img.onload = () => {
    const plate = makePlate(img);
    if (!plate) {
      slot.status = "error";
      notify();
      return;
    }
    slot.plate = plate;
    slot.status = "ready";
    notify();
  };
  img.onerror = () => {
    slot.status = "error";
    notify();
  };
  img.src = src;
}

/** Start fetching every level logo. Safe to call more than once. Call when the game overlay opens. */
export function preloadGameLogos(levels: readonly GameLevel[]): void {
  logoFilter = readLogoFilter();
  for (const level of levels) {
    if (level.logo) loadOne(level.id, level.logo.src);
  }
}

export function getGameLogoPlate(id: string): HTMLCanvasElement | null {
  const slot = cache.get(id);
  return slot?.status === "ready" && slot.plate ? slot.plate : null;
}

export function isGameLogoReady(id: string): boolean {
  return cache.get(id)?.status === "ready";
}

export function subscribeGameLogos(onStoreChange: () => void): () => void {
  listeners.add(onStoreChange);
  return () => {
    listeners.delete(onStoreChange);
  };
}

export function resetGameLogoCache(): void {
  cache.clear();
  notify();
}

/** Test-only: mark a logo ready with an already-tinted plate. */
export function setGameLogoPlateForTests(id: string, plate: HTMLCanvasElement): void {
  cache.set(id, { status: "ready", plate });
  notify();
}
