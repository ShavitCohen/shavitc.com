"use client";

import { useEffect } from "react";
import { useMergeProgressContext } from "@/context/MergeProgress";

export function CompleteFlag() {
  const { complete } = useMergeProgressContext();
  useEffect(() => {
    if (complete) document.documentElement.setAttribute("data-complete", "");
    else document.documentElement.removeAttribute("data-complete");
    return () => document.documentElement.removeAttribute("data-complete");
  }, [complete]);
  return null;
}
