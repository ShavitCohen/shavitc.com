"use client";

import { useEffect } from "react";

export function HydrateFlag() {
  useEffect(() => {
    document.documentElement.setAttribute("data-hydrated", "");
  }, []);
  return null;
}
