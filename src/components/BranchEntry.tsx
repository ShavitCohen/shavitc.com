"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import type { CareerBranch } from "@/content/types";
import { formatYears } from "@/content/format-years";
import { useMergeProgressContext } from "@/context/MergeProgress";

type VisualState =
  | "idle"
  | "forking"
  | "checks"
  | "ready"
  | "merging"
  | "merged";

function motionAllowed() {
  return document.documentElement.getAttribute("data-motion") === "full";
}

function subscribeMotion(onStoreChange: () => void) {
  const media = window.matchMedia("(prefers-reduced-motion: no-preference)");
  media.addEventListener("change", onStoreChange);
  return () => media.removeEventListener("change", onStoreChange);
}

function motionFullSnapshot() {
  return document.documentElement.getAttribute("data-motion") === "full";
}

export function BranchEntry({
  branch,
  breathe,
  showHint,
  hint,
}: {
  branch: CareerBranch;
  breathe: boolean;
  showHint: boolean;
  hint: string;
}) {
  const { isMerged, merge, ui } = useMergeProgressContext();
  const merged = isMerged(branch.id);
  const years = formatYears(branch.years);
  const detailId = useId();
  const ref = useRef<HTMLLIElement>(null);
  const [open, setOpen] = useState(true);
  const [visual, setVisual] = useState<VisualState>("ready");
  const [merging, setMerging] = useState(false);
  const [preview, setPreview] = useState(false);
  const motionFull = useSyncExternalStore(
    subscribeMotion,
    motionFullSnapshot,
    () => false,
  );
  const mergedRef = useRef(merged);
  useLayoutEffect(() => {
    mergedRef.current = merged;
  }, [merged]);

  useEffect(() => {
    if (!motionAllowed()) return;
    const node = ref.current;
    if (!node) return;
    let cancelled = false;
    // Initial idle only on mount. Merged status is read from a ref so a
    // sibling merge (new isMerged identity) cannot reset this entry to idle.
    const frame = window.requestAnimationFrame(() => {
      if (cancelled || mergedRef.current) return;
      setVisual((current) => (current === "ready" ? "idle" : current));
    });
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry || mergedRef.current) return;
        const top = entry.boundingClientRect.top;
        const vh = window.innerHeight;
        if (top < vh * 0.5 && (entry.isIntersecting || top < vh * 0.8)) {
          setVisual((current) =>
            current === "merging" || current === "merged" ? current : "ready",
          );
          return;
        }
        if (entry.isIntersecting || top < vh * 0.8) {
          setVisual((current) => (current === "idle" ? "forking" : current));
        }
      },
      { rootMargin: "0px 0px -20% 0px", threshold: [0, 0.25, 0.5, 1] },
    );
    observer.observe(node);
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [branch.id]);

  useEffect(() => {
    if (visual !== "forking" || !motionAllowed()) return;
    const timer = window.setTimeout(() => setVisual("checks"), 400);
    return () => window.clearTimeout(timer);
  }, [visual]);

  useEffect(() => {
    if (visual !== "checks") return;
    const timer = window.setTimeout(() => setVisual("ready"), 430);
    return () => window.clearTimeout(timer);
  }, [visual]);

  function activate() {
    if (merged) {
      setOpen((value) => !value);
      return;
    }
    const skip = !motionAllowed() || visual !== "ready";
    if (!skip) {
      setMerging(true);
      window.setTimeout(() => {
        merge(branch.id);
        setMerging(false);
        setOpen(true);
      }, 320);
    } else {
      merge(branch.id);
      setOpen(true);
    }
    if (
      motionAllowed() &&
      "vibrate" in navigator &&
      typeof navigator.vibrate === "function"
    ) {
      try {
        navigator.vibrate(8);
      } catch {
        // optional
      }
    }
  }

  const state: VisualState = merged
    ? "merged"
    : merging
      ? "merging"
      : visual;
  const forkPath = preview
    ? "M 0 16 C 18 16, 24 16, 48 16"
    : "M 0 8 C 8 8, 18 16, 48 16";
  const mergedPath = "M 0 16 L 48 16";
  const expanded = merged ? open : !motionFull;

  return (
    <li
      ref={ref}
      className="entry"
      data-id={branch.id}
      data-state={state}
      data-open={merged ? (open ? "true" : "false") : "false"}
      data-breathe={breathe && state === "ready" ? "true" : "false"}
      data-preview={preview ? "true" : "false"}
    >
      <svg className="entry-branch" viewBox="0 0 56 32" aria-hidden="true">
        <path d={merged || merging ? mergedPath : forkPath} pathLength="1" />
      </svg>
      <svg className="merge-node" viewBox="0 0 14 14" aria-hidden="true">
        <circle className="merge-node__ring" cx="7" cy="7" r="5.5" />
        <path className="merge-node__check" d="M4 7.2 L6.1 9.2 L10 4.8" />
      </svg>
      <h3 className="type-h3">
        <button
          type="button"
          className="entry__header"
          aria-expanded={expanded}
          aria-controls={detailId}
          suppressHydrationWarning
          onClick={activate}
          onPointerEnter={() => {
            if (!merged && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
              setPreview(true);
            }
          }}
          onPointerLeave={() => setPreview(false)}
        >
          <span className="entry__org">{branch.org}</span>
          <span className="type-meta entry__role">{branch.role}</span>
          {years ? <span className="type-meta entry__years">{years}</span> : null}
          {branch.viaTikal ? (
            <span className="type-meta entry__via">via Tikal</span>
          ) : null}
          <span className="visually-hidden">
            {merged ? "merged" : "ready to merge"}
          </span>
        </button>
      </h3>
      <ul className="role-checks type-small" aria-hidden="true">
        {ui.mergeRoles.map((role) => (
          <li className="role-checks__item" key={role}>
            <svg className="role-checks__tick" viewBox="0 0 10 8" aria-hidden="true">
              <path
                d="M1 4 L3.6 6.5 L9 1.2"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.4"
              />
            </svg>
            {role}
          </li>
        ))}
      </ul>
      {showHint && !merged ? (
        <p className="merge-hint type-small">{hint}</p>
      ) : null}
      {branch.detail ? (
        <div className="entry__detail" id={detailId}>
          <div className="entry__detail-inner">
            <p className="type-body">{branch.detail}</p>
          </div>
        </div>
      ) : (
        <div id={detailId} hidden />
      )}
    </li>
  );
}
