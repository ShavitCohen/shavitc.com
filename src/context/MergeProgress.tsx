"use client";

import { createContext, useContext, type ReactNode } from "react";
import {
  useMergeProgress,
  type MergeProgress,
} from "@/hooks/useMergeProgress";

export type MergeUiStrings = {
  mergeCounter: string;
  mergeComplete: string;
  mergeLiveMerged: string;
  mergeLiveComplete: string;
  mergeReset: string;
  mergeHintPointer: string;
  mergeHintTouch: string;
  mergeKeyboardHint: string;
  mergeRoles: readonly string[];
};

export type MergeContextValue = MergeProgress & {
  ids: readonly string[];
  ui: MergeUiStrings;
};

const MergeProgressContext = createContext<MergeContextValue | null>(null);

export function MergeProvider({
  ids,
  orgById,
  ui,
  children,
}: {
  ids: readonly string[];
  orgById: Readonly<Record<string, string>>;
  ui: MergeUiStrings;
  children: ReactNode;
}) {
  const progress = useMergeProgress(ids, {
    orgById,
    liveMerged: ui.mergeLiveMerged,
    liveComplete: ui.mergeLiveComplete,
  });
  return (
    <MergeProgressContext.Provider value={{ ...progress, ids, ui }}>
      {children}
    </MergeProgressContext.Provider>
  );
}

export function useMergeProgressContext(): MergeContextValue {
  const value = useContext(MergeProgressContext);
  if (!value) {
    throw new Error("useMergeProgressContext must be used inside MergeProvider");
  }
  return value;
}
