"use client";

import { footer, uiStrings } from "@/content";
import { useMergeProgressContext } from "@/context/MergeProgress";

export function SiteFooter() {
  const { reset } = useMergeProgressContext();
  return (
    <footer className="footer">
      <p className="type-small">{footer.copyright}</p>
      <button type="button" className="type-small" onClick={reset}>
        {uiStrings.mergeReset}
      </button>
    </footer>
  );
}
