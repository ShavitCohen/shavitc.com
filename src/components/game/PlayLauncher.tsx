"use client";

import { useRef, useState, type ComponentType } from "react";
import type { GameLevel } from "@/game/types";

type OverlayProps = {
  levels: GameLevel[];
  onClose: () => void;
  whatsappHref: string;
  whatsappLabel: string;
  emailHref: string;
  emailLabel: string;
};

/**
 * The visible Play section and its buttons. The game itself (canvas engine,
 * renderer, overlay UI, and the fact sentences) is a separate chunk loaded
 * only when Play is pressed, so first-load JS is unchanged and the facts
 * are not in the initial HTML.
 */
export function PlayLauncher({
  levels,
  previewOnly,
  whatsappHref,
  whatsappLabel,
  emailHref,
  emailLabel,
}: {
  levels: GameLevel[];
  previewOnly: boolean;
  whatsappHref: string;
  whatsappLabel: string;
  emailHref: string;
  emailLabel: string;
}) {
  const [Overlay, setOverlay] = useState<ComponentType<OverlayProps> | null>(null);
  const opener = useRef<HTMLButtonElement | null>(null);

  const open = (button: HTMLButtonElement) => {
    opener.current = button;
    if (Overlay) return;
    void import("@/components/game/GameOverlay").then((m) => setOverlay(() => m.GameOverlay));
  };

  const close = () => {
    setOverlay(null);
    // Give focus back once the modal dialog has left the DOM (a modal keeps the page inert until then).
    window.setTimeout(() => opener.current?.focus(), 0);
  };

  return (
    <section className="play" id="play" aria-labelledby="play-title" data-preview-only={previewOnly || undefined}>
      <p className="play__kicker pixel">World 3 · the arcade</p>
      <h2 id="play-title" className="play__title">
        Play
      </h2>
      <p className="play__dek">Run through my career as Player 1. Every coin is a fact about me.</p>
      <div className="play__actions">
        <button type="button" className="play__button play__button--primary pixel" onClick={(e) => open(e.currentTarget)}>
          ▶ Insert coin · Play
        </button>
      </div>
      {previewOnly ? <p className="play__preview pixel">Preview only · hidden on production</p> : null}
      {Overlay ? (
        <Overlay
          levels={levels}
          onClose={close}
          whatsappHref={whatsappHref}
          whatsappLabel={whatsappLabel}
          emailHref={emailHref}
          emailLabel={emailLabel}
        />
      ) : null}
    </section>
  );
}
