"use client";

import { useEffect, useState } from "react";
import type { GameLevel } from "@/game/types";
import { isGameLogoReady } from "@/game/logo-cache";

/**
 * Current-level sign in the runner. Shows the official monochrome mark once it
 * has loaded; otherwise the company name, in the same reserved slot so the
 * layout does not jump.
 */
export function GameLevelBanner({ level }: { level: GameLevel }) {
  const [ready, setReady] = useState(() => isGameLogoReady(level.id));

  useEffect(() => {
    if (isGameLogoReady(level.id)) {
      setReady(true);
      return;
    }
    setReady(false);
    const t = window.setInterval(() => {
      if (isGameLogoReady(level.id)) {
        setReady(true);
        window.clearInterval(t);
      }
    }, 80);
    return () => window.clearInterval(t);
  }, [level.id]);

  const showLogo = ready && Boolean(level.logo);

  return (
    <div className="game__banner">
      <p className="pixel game__banner-tag">{level.tag}</p>
      <p className="game__banner-org">
        {showLogo && level.logo ? (
          <>
            {/* CSS filter tints official marks; next/image is less reliable on SVG. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              className="game__banner-logo"
              src={level.logo.src}
              alt=""
              width={level.logo.width}
              height={level.logo.height}
              data-testid="game-banner-logo"
              decoding="async"
            />
            <span className="visually-hidden">{level.org}</span>
          </>
        ) : (
          level.org
        )}
      </p>
    </div>
  );
}
