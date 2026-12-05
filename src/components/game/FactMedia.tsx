"use client";

import { useEffect, useRef } from "react";
import { MOTION_EVENT, motionAllowed } from "@/lib/motion-pref";
import type { GameFact } from "@/game/types";

/**
 * Optional fact media. With no media, a neutral palette frame says
 * "Photo/Video coming soon". Videos are muted, playsInline, with a poster,
 * and never autoplay when Motion is off.
 */
export function FactMedia({ fact, size }: { fact: GameFact; size: "thumb" | "large" }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const media = fact.media;

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    const sync = () => {
      if (motionAllowed()) void v.play().catch(() => {});
      else v.pause();
    };
    sync();
    window.addEventListener(MOTION_EVENT, sync);
    return () => window.removeEventListener(MOTION_EVENT, sync);
  }, [media]);

  const cls = `fact-media fact-media--${size}`;
  if (!media) {
    return (
      <div className={`${cls} fact-media--empty`} role="img" aria-label="Photo or video coming soon">
        <span className="pixel">
          Photo/<wbr />Video coming soon
        </span>
      </div>
    );
  }
  if (media.type === "image") {
    // eslint-disable-next-line @next/next/no-img-element
    return <img className={cls} src={media.src} alt={media.alt} loading="lazy" decoding="async" />;
  }
  return (
    <video
      ref={videoRef}
      className={cls}
      src={media.src}
      poster={media.poster}
      aria-label={media.alt}
      muted
      playsInline
      loop
      controls={size === "large"}
      preload="metadata"
    />
  );
}
