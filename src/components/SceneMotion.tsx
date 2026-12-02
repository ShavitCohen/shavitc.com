"use client";

import { useEffect } from "react";
import { MOTION_EVENT, motionAllowed } from "@/lib/motion-pref";
import { startScenes } from "@/lib/scenes";

/**
 * Starts the scroll scenes after hydration whenever motion is allowed, and
 * stops them when the visitor turns motion off with the Motion button.
 */
export function SceneMotion() {
  useEffect(() => {
    let stop: (() => void) | undefined;
    let starting = false;
    let unmounted = false;

    const sync = () => {
      if (motionAllowed()) {
        if (stop || starting) return;
        starting = true;
        document.documentElement.setAttribute("data-motion", "full");
        void startScenes()
          .then((cleanup) => {
            starting = false;
            if (unmounted || !motionAllowed()) cleanup();
            else stop = cleanup;
          })
          .catch(() => {
            starting = false;
          });
      } else {
        stop?.();
        stop = undefined;
      }
    };

    sync();
    window.addEventListener(MOTION_EVENT, sync);
    return () => {
      unmounted = true;
      window.removeEventListener(MOTION_EVENT, sync);
      stop?.();
    };
  }, []);
  return null;
}
