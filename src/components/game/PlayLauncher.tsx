"use client";

import { useRef, useState, useSyncExternalStore, type ComponentType } from "react";
import { previewRequested } from "@/game/gate";
import type { GameContent } from "@/game/types";

type OverlayProps = { content: GameContent; onClose: () => void; initialView?: "title" | "facts" };

/**
 * The visible Play section and its buttons. The game itself (canvas engine,
 * renderer, overlay UI) is a separate chunk loaded only when Play or
 * Read all facts is pressed, so first-load JS is unchanged.
 */
export function PlayLauncher({ content, previewOnly }: { content: GameContent; previewOnly: boolean }) {
  // ?game=1 is read from the URL on the client only (no hydration mismatch: server snapshot = false).
  const preview = useSyncExternalStore(
    () => () => {},
    () => previewRequested(window.location.search),
    () => false,
  );
  const visible = !previewOnly || preview;
  const [Overlay, setOverlay] = useState<ComponentType<OverlayProps> | null>(null);
  const [view, setView] = useState<"title" | "facts">("title");
  const opener = useRef<HTMLButtonElement | null>(null);

  const open = (next: "title" | "facts", button: HTMLButtonElement) => {
    opener.current = button;
    setView(next);
    if (Overlay) return;
    void import("@/components/game/GameOverlay").then((m) => setOverlay(() => m.GameOverlay));
  };

  const close = () => {
    setOverlay(null);
    // Give focus back once the modal dialog has left the DOM (a modal keeps the page inert until then).
    window.setTimeout(() => opener.current?.focus(), 0);
  };

  if (!visible) return null;

  return (
    <section className="play" id="play" aria-labelledby="play-title" data-preview-only={previewOnly || undefined}>
      <p className="play__kicker pixel">World 3 · the arcade</p>
      <h2 id="play-title" className="play__title">
        Play
      </h2>
      <p className="play__dek">Run through my career as Player 1. Every coin is a fact about me.</p>
      <div className="play__actions">
        <button type="button" className="play__button play__button--primary pixel" onClick={(e) => open("title", e.currentTarget)}>
          ▶ Insert coin · Play
        </button>
        <button type="button" className="play__button pixel" onClick={(e) => open("facts", e.currentTarget)}>
          Read all facts
        </button>
      </div>
      {previewOnly ? <p className="play__preview pixel">Preview only · hidden on production</p> : null}
      {Overlay ? <Overlay content={content} onClose={close} initialView={view} /> : null}
    </section>
  );
}
