"use client";

import { createContext, useContext, type ReactNode } from "react";
import {
  useMergeProgress,
  type MergeProgress,
} from "@/hooks/useMergeProgress";

const MergeProgressContext = createContext<MergeProgress | null>(null);

export function MergeProvider({
  ids,
  children,
}: {
  ids: readonly string[];
  children: ReactNode;
}) {
  const value = useMergeProgress(ids);
  return (
    <MergeProgressContext.Provider value={value}>
      {children}
    </MergeProgressContext.Provider>
  );
}

export function useMergeProgressContext(): MergeProgress {
  const value = useContext(MergeProgressContext);
  if (!value) {
    throw new Error("useMergeProgressContext must be used inside MergeProvider");
  }
  return value;
}
