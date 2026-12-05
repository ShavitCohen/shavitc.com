"use client";

import { lazy, Suspense, useSyncExternalStore } from "react";
import { readWinner, WINNER_EVENT } from "@/game/winner-store";

const WinnerChrome = lazy(() => import("@/components/game/WinnerChrome"));

function subscribe(onChange: () => void) {
  window.addEventListener(WINNER_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(WINNER_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

/**
 * Tiny first-load hook: if this visitor has already (or just) completed all
 * 12 facts, lazy-load the Player 1 mode chrome. The winners note and
 * WhatsApp greeting live in that chunk, not here.
 */
export function WinnerModeRoot() {
  const on = useSyncExternalStore(
    subscribe,
    () => Boolean(readWinner()),
    () => false,
  );
  if (!on) return null;
  return (
    <Suspense fallback={null}>
      <WinnerChrome />
    </Suspense>
  );
}
