"use client";

import { useEffect, useState } from "react";
import { MOTION_EVENT, motionAllowed, setMotionChoice } from "@/lib/motion-pref";

/** Lets a visitor turn the parallax on or off, whatever their system setting says. */
export function MotionToggle({ className, label }: { className?: string; label: string }) {
  const [on, setOn] = useState<boolean | null>(null);
  useEffect(() => {
    const sync = () => setOn(motionAllowed());
    sync();
    window.addEventListener(MOTION_EVENT, sync);
    return () => window.removeEventListener(MOTION_EVENT, sync);
  }, []);
  return (
    <button
      type="button"
      className={`motion-toggle pixel${className ? ` ${className}` : ""}`}
      aria-pressed={on === true}
      onClick={() => setMotionChoice(!motionAllowed())}
      hidden={on === null}
    >
      {label}: {on ? "on" : "off"}
    </button>
  );
}
