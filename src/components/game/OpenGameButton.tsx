"use client";

import { useEffect, useState } from "react";
import { requestOpenGame } from "@/lib/open-game";
import { readWinner, WINNER_EVENT } from "@/game/winner-store";

export function OpenGameButton({
  className,
  "data-testid": testId,
}: {
  className?: string;
  "data-testid"?: string;
}) {
  const [won, setWon] = useState(false);
  useEffect(() => {
    const sync = () => setWon(!!readWinner());
    sync();
    window.addEventListener(WINNER_EVENT, sync);
    return () => window.removeEventListener(WINNER_EVENT, sync);
  }, []);
  return (
    <button
      type="button"
      className={className}
      data-testid={testId}
      onClick={(e) => requestOpenGame(e.currentTarget)}
    >
      {won ? "▶ Play again" : "▶ Insert coin · Play"}
    </button>
  );
}
