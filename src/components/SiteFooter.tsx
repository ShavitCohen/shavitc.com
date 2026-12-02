"use client";

import type { FooterContent } from "@/content/types";
import { useMergeProgressContext } from "@/context/MergeProgress";

export function SiteFooter({ footer }: { footer: FooterContent }) {
  const { reset, ui } = useMergeProgressContext();
  return (
    <footer className="footer">
      <p className="type-small">{footer.copyright}</p>
      <button type="button" className="type-small" onClick={reset}>
        {ui.mergeReset}
      </button>
    </footer>
  );
}
