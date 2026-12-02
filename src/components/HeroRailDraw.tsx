"use client";

import { useEffect } from "react";

export function HeroRailDraw() {
  useEffect(() => {
    const start = () =>
      document.documentElement.setAttribute("data-hero-rail", "on");
    const ric = window.requestIdleCallback?.bind(window);
    if (ric) {
      const id = ric(start, { timeout: 600 });
      return () => window.cancelIdleCallback?.(id);
    }
    const timer = window.setTimeout(start, 600);
    return () => window.clearTimeout(timer);
  }, []);
  return null;
}
