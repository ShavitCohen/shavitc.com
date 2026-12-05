"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { winnerHeadline, winnerNote, winnerWhatsAppHref } from "@/game/winner-data";
import { clearWinner, formatRunTime, readWinner, saveWinner, type WinnerState } from "@/game/winner-store";
import { WinnerShareCard } from "@/components/game/WinnerShareCard";

const TITLE_ID = "hero-title";
const SLOT_ID = "winner-root";

function useWinnerSlot() {
  return useSyncExternalStore(
    () => () => {},
    () => document.getElementById(SLOT_ID),
    () => null,
  );
}

export default function WinnerChrome() {
  const [winner, setWinner] = useState<WinnerState | null>(() => readWinner());
  const host = useWinnerSlot();

  useEffect(() => {
    const html = document.documentElement;
    const title = document.getElementById(TITLE_ID);
    const original = title?.textContent ?? "";
    html.setAttribute("data-winner", "on");
    if (title) title.textContent = winnerHeadline;
    return () => {
      html.removeAttribute("data-winner");
      if (title) title.textContent = original;
    };
  }, []);

  if (!winner || !host) return null;

  return createPortal(
    <aside className="winner" aria-label="Player 1 mode">
      <p className="winner__kicker pixel">Player 1 mode · {formatRunTime(winner.time)}</p>
      <p className="winner__note">{winnerNote}</p>
      <div className="winner__actions">
        <a className="winner__btn winner__btn--acid pixel" href={winnerWhatsAppHref} target="_blank" rel="noopener">
          Say hi on WhatsApp
        </a>
        <button type="button" className="winner__btn pixel" onClick={() => clearWinner()}>
          Reset Player 1 mode
        </button>
      </div>
      <WinnerShareCard
        winner={winner}
        onName={(name) => {
          const next = saveWinner({ ...winner, name });
          setWinner(next);
        }}
      />
    </aside>,
    host,
  );
}
