"use client";

import { useEffect, useState } from "react";
import { careerBranches, formatMergeCounter, uiStrings } from "@/content";
import { useMergeProgressContext } from "@/context/MergeProgress";

export function MergeCounter() {
  const { merged, complete, total, nextUnmergedId } = useMergeProgressContext();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const sections = [
      document.getElementById("selected-work"),
      document.getElementById("products"),
    ].filter((node): node is HTMLElement => Boolean(node));
    if (sections.length === 0) return;
    const seen = new Map<Element, boolean>();
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) seen.set(entry.target, entry.isIntersecting);
      setVisible([...seen.values()].some(Boolean));
    });
    for (const section of sections) observer.observe(section);
    return () => observer.disconnect();
  }, []);

  function jump() {
    const id = nextUnmergedId();
    if (!id) return;
    const node = document.querySelector<HTMLElement>(`[data-id="${id}"] button`);
    node?.scrollIntoView({
      block: "center",
      behavior:
        document.documentElement.getAttribute("data-motion") === "full"
          ? "smooth"
          : "auto",
    });
    node?.focus();
  }

  const glyphSegments = careerBranches.map((branch) => merged.has(branch.id));

  return (
    <button
      type="button"
      className="merge-counter"
      data-visible={visible ? "true" : "false"}
      data-complete={complete ? "true" : "false"}
      onClick={jump}
      aria-label={
        complete
          ? uiStrings.mergeComplete
          : formatMergeCounter(merged.size, total)
      }
    >
      <svg className="merge-counter__glyph" viewBox="0 0 8 24" aria-hidden="true">
        {glyphSegments.map((ink, index) => (
          <rect
            key={careerBranches[index].id}
            x="3"
            y={index * 2}
            width="2"
            height="1.7"
            fill={ink ? "var(--ink)" : "var(--celadon)"}
          />
        ))}
      </svg>
      <span className="type-meta">
        {complete
          ? uiStrings.mergeComplete
          : formatMergeCounter(merged.size, total)}
      </span>
    </button>
  );
}
