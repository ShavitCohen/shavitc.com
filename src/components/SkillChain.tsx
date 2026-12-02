"use client";

import { useEffect, useRef, useState } from "react";
import type { SkillChainStep } from "@/content/types";

export function SkillChain({ steps }: { steps: readonly SkillChainStep[] }) {
  const ref = useRef<HTMLUListElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry && entry.intersectionRatio >= 0.4) setShown(true);
      },
      { threshold: [0.4] },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <ul
      className="skill-chain"
      ref={ref}
      data-shown={shown ? "true" : "false"}
      aria-label="Skill chain"
    >
      {steps.map((step) => (
        <li
          className={
            step.terminal
              ? "skill-chain__item skill-chain__item--terminal"
              : "skill-chain__item"
          }
          key={step.id}
        >
          <span className="skill-chain__node" aria-hidden="true" />
          <span className="type-meta">{step.label}</span>
        </li>
      ))}
    </ul>
  );
}
