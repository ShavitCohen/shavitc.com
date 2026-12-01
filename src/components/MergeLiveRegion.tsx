"use client";

import { useMergeProgressContext } from "@/context/MergeProgress";

export function MergeLiveRegion() {
  const { announcement } = useMergeProgressContext();
  return (
    <div className="visually-hidden" aria-live="polite" aria-atomic="true">
      {announcement}
    </div>
  );
}
