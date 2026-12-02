"use client";

import { useEffect, useState } from "react";
import { useMergeProgressContext } from "@/context/MergeProgress";

function formatCounter(template: string, n: number, total: number): string {
  return template.replace("{n}", String(n)).replace("{total}", String(total));
}

export function MergeCounter() {
  const { merged, complete, total, nextUnmergedId, ids, ui } =
    useMergeProgressContext();
  const [visible, setVisible] = useState(false);
  const [focused, setFocused] = useState(false);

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

  const label = complete
    ? ui.mergeComplete
    : formatCounter(ui.mergeCounter, merged.size, total);

  return (
    <button
      type="button"
      className="merge-counter"
      data-visible={visible || focused ? "true" : "false"}
      data-complete={complete ? "true" : "false"}
      onClick={jump}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      aria-label={label}
    >
      <svg className="merge-counter__glyph" viewBox="0 0 8 24" aria-hidden="true">
        {ids.map((id, index) => (
          <rect
            key={id}
            x="3"
            y={index * 2}
            width="2"
            height="1.7"
            fill={merged.has(id) ? "var(--ink)" : "var(--celadon)"}
          />
        ))}
      </svg>
      <span className="type-meta">{label}</span>
    </button>
  );
}
