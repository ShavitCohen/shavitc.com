"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { winnerHeadline, winnerNote, winnerWhatsAppHref } from "@/game/winner-data";
import { clearWinner, consumeJustWon, formatRunTime, peekJustWon, readWinner, saveWinner, type WinnerState } from "@/game/winner-store";
import { WinnerShareCard } from "@/components/game/WinnerShareCard";
import { LAYOUT_EVENT } from "@/lib/layout-event";

const TITLE_ID = "hero-title";
const SLOT_ID = "winner-root";
const FACT_COUNT = 12;

function useWinnerSlot() {
  return useSyncExternalStore(
    () => () => {},
    () => document.getElementById(SLOT_ID),
    () => null,
  );
}

/**
 * Player 1 mode: the headline changes, and a winners band follows the hero with the note,
 * the WhatsApp button and the share card. Loaded lazily, so none of this copy is in the first-load page.
 * When the game overlay is still open as this mounts, the visitor has just won (rather than returning with a saved win).
 */
export default function WinnerChrome() {
  const [winner, setWinner] = useState<WinnerState | null>(() => readWinner());
  const host = useWinnerSlot();
  const titleRef = useRef<HTMLHeadingElement>(null);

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

  // The band changes the page height above the pinned sections: ask them to re-measure.
  useEffect(() => {
    if (!host || !winner) return;
    window.dispatchEvent(new Event(LAYOUT_EVENT));
    return () => {
      window.dispatchEvent(new Event(LAYOUT_EVENT));
    };
  }, [host, winner]);

  // Just won: once the game overlay has closed, bring the band into view and move focus to it.
  // The just-won flag covers the case where the overlay is already gone when this mounts,
  // so a stray close cannot leave the visitor looking at the Play section with no reveal.
  useEffect(() => {
    if (!host) return;
    const live = peekJustWon() || !!document.querySelector("dialog.game[open]");
    if (!live) return;
    let settle = 0;
    const started = Date.now();
    const reveal = () => {
      consumeJustWon();
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      host.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      titleRef.current?.focus({ preventScroll: true });
    };
    const poll = window.setInterval(() => {
      const open = document.querySelector("dialog.game[open]");
      if (open && Date.now() - started < 20_000) return;
      window.clearInterval(poll);
      settle = window.setTimeout(reveal, 350);
    }, 150);
    return () => {
      window.clearInterval(poll);
      window.clearTimeout(settle);
    };
  }, [host]);

  if (!winner || !host) return null;

  return createPortal(
    <section className="winner" id="player-1" aria-labelledby="player-1-title">
      <div className="winner__inner">
        <div className="winner__lead">
          <p className="winner__kicker pixel">Player 1 mode · run {formatRunTime(winner.time)}</p>
          <div className="winner__facts" aria-hidden="true">
            {Array.from({ length: FACT_COUNT }, (_, i) => (
              <span key={i} className="winner__fact" style={{ animationDelay: `${i * 70}ms` }} />
            ))}
          </div>
          <h2 id="player-1-title" ref={titleRef} tabIndex={-1} className="winner__title">
            All {FACT_COUNT} facts collected
          </h2>
          <p className="winner__note">{winnerNote}</p>
          <div className="winner__actions">
            <a className="winner__btn winner__btn--acid pixel" href={winnerWhatsAppHref} target="_blank" rel="noopener">
              Say hi on WhatsApp
            </a>
            <button type="button" className="winner__reset pixel" onClick={() => clearWinner()}>
              Reset Player 1 mode
            </button>
          </div>
        </div>
        <WinnerShareCard
          winner={winner}
          onName={(name) => {
            const next = saveWinner({ ...winner, name });
            setWinner(next);
          }}
        />
      </div>
    </section>,
    host,
  );
}
