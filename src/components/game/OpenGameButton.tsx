"use client";

import { requestOpenGame } from "@/lib/open-game";

/**
 * CTA label is chosen with `html[data-winner]` (set in a pre-paint script) so
 * a returning winner never sees a flash of "Insert coin".
 */
export function OpenGameButton({
  className,
  "data-testid": testId,
}: {
  className?: string;
  "data-testid"?: string;
}) {
  return (
    <button
      type="button"
      className={className}
      data-testid={testId}
      onClick={(e) => requestOpenGame(e.currentTarget)}
    >
      <span className="play-cta__fresh">▶ Insert coin · Play</span>
      <span className="play-cta__won">▶ Play again</span>
    </button>
  );
}
