"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import type { CareerBranch, CareerRoot } from "@/content/types";
import { BranchEntry } from "@/components/BranchEntry";
import { useMergeProgressContext } from "@/context/MergeProgress";

export function SelectedWork({
  roots,
  branches,
}: {
  roots: readonly CareerRoot[];
  branches: readonly CareerBranch[];
}) {
  const { merged, isMerged, merge, nextUnmergedId, ui } = useMergeProgressContext();
  const listRef = useRef<HTMLOListElement>(null);
  const [hintVisible, setHintVisible] = useState(false);
  const [isFinePointer, setIsFinePointer] = useState(true);
  const firstReadyId = branches.find((branch) => !isMerged(branch.id))?.id;

  useEffect(() => {
    const media = window.matchMedia("(hover: hover) and (pointer: fine)");
    const update = () => setIsFinePointer(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  function onKeyDown(event: KeyboardEvent<HTMLOListElement>) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const key = event.key;
    if (!["j", "k", "J", "K", "m", "M", "ArrowDown", "ArrowUp"].includes(key)) {
      return;
    }
    event.preventDefault();
    const buttons = Array.from(
      listRef.current?.querySelectorAll<HTMLButtonElement>("button[aria-expanded]") ?? [],
    );
    const current = buttons.findIndex((button) => button === document.activeElement);
    if (key === "j" || key === "J" || key === "ArrowDown") {
      buttons[Math.min(current + 1, buttons.length - 1)]?.focus();
      return;
    }
    if (key === "k" || key === "K" || key === "ArrowUp") {
      buttons[Math.max(current - 1, 0)]?.focus();
      return;
    }
    const focused = current >= 0 ? branches[current] : undefined;
    if (focused && !isMerged(focused.id)) {
      merge(focused.id);
      return;
    }
    const next = nextUnmergedId(focused?.id);
    if (!next) return;
    merge(next);
    const index = branches.findIndex((branch) => branch.id === next);
    buttons[index]?.focus();
  }

  return (
    <section
      className="section"
      aria-labelledby="work-heading"
      id="selected-work"
      data-hud="work"
    >
      <div className="rail-seg" aria-hidden="true" />
      <h2 id="work-heading" className="type-h2">
        Selected work
      </h2>
      {hintVisible ? (
        <p className="keyboard-hint type-small">{ui.mergeKeyboardHint}</p>
      ) : null}
      <ul className="roots">
        {roots.map((root) => (
          <li className="root" key={root.id}>
            <span className="root__node" aria-hidden="true" />
            <p className="type-meta">{root.label}</p>
          </li>
        ))}
      </ul>
      <ol
        ref={listRef}
        className="branches"
        onKeyDown={onKeyDown}
        onFocusCapture={(event) => {
          if (
            event.target instanceof HTMLElement &&
            event.target.matches("button") &&
            event.target.matches(":focus-visible")
          ) {
            setHintVisible(true);
          }
        }}
      >
        {branches.map((branch) => (
          <BranchEntry
            key={branch.id}
            branch={branch}
            breathe={firstReadyId === branch.id}
            showHint={merged.size === 0 && firstReadyId === branch.id}
            hint={
              isFinePointer ? ui.mergeHintPointer : ui.mergeHintTouch
            }
          />
        ))}
      </ol>
    </section>
  );
}
