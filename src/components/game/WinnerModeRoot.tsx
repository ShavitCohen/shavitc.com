"use client";

import { lazy, Suspense, useEffect, useState } from "react";
import { readWinner, WINNER_EVENT } from "@/game/winner-store";

const WinnerChrome = lazy(() => import("@/components/game/WinnerChrome"));

/**
 * Tiny first-load hook: if this visitor has already (or just) completed all
 * 12 facts, lazy-load the Player 1 mode chrome. The winners note and
 * WhatsApp greeting live in that chunk, not here.
 */
export function WinnerModeRoot() {
  const [on, setOn] = useState(false);

  useEffect(() => {
    const sync = () => setOn(Boolean(readWinner()));
    sync();
    window.addEventListener(WINNER_EVENT, sync);
    return () => window.removeEventListener(WINNER_EVENT, sync);
  }, []);

  if (!on) return null;
  return (
    <Suspense fallback={null}>
      <WinnerChrome />
    </Suspense>
  );
}
