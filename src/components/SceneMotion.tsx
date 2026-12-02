"use client";

import { useEffect } from "react";
import { startScenes } from "@/lib/scenes";

/**
 * Loads the scroll scenes after hydration. Nothing runs when the visitor
 * prefers reduced motion, or when the pre-paint gate removed `data-motion`
 * (failed hydration): the page then stays in its static, readable layout.
 */
export function SceneMotion() {
  useEffect(() => {
    const html = document.documentElement;
    if (html.getAttribute("data-motion") !== "full") return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let stop: (() => void) | undefined;
    let cancelled = false;
    void startScenes().then((cleanup) => {
      if (cancelled) cleanup();
      else stop = cleanup;
    });
    return () => {
      cancelled = true;
      stop?.();
    };
  }, []);
  return null;
}
