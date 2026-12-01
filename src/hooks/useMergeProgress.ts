"use client";

import { useCallback, useMemo, useState, useSyncExternalStore } from "react";
import {
  careerBranches,
  formatLiveComplete,
  formatLiveMerged,
} from "@/content";
import {
  clearMergedIds,
  readMergedIds,
  snapshotMerged,
  subscribeMerged,
  writeMergedIds,
} from "@/lib/storage";

export type MergeProgress = {
  merged: ReadonlySet<string>;
  total: number;
  complete: boolean;
  announcement: string;
  merge: (id: string) => void;
  reset: () => void;
  isMerged: (id: string) => boolean;
  nextUnmergedId: (fromId?: string) => string | undefined;
};

export function useMergeProgress(ids: readonly string[]): MergeProgress {
  const validIds = useMemo(() => new Set(ids), [ids]);
  const stored = useSyncExternalStore(
    subscribeMerged,
    () => snapshotMerged(validIds),
    () => "[]",
  );
  const merged = useMemo(
    () => new Set(JSON.parse(stored) as string[]),
    [stored],
  );
  const [announcement, setAnnouncement] = useState("");
  const total = ids.length;

  const merge = useCallback(
    (id: string) => {
      if (!validIds.has(id)) return;
      const current = readMergedIds(validIds);
      if (current.includes(id)) return;
      const next = [...current, id];
      writeMergedIds(next);
      const org =
        careerBranches.find((branch) => branch.id === id)?.org ?? id;
      setAnnouncement(
        next.length === total
          ? formatLiveComplete(total)
          : formatLiveMerged(org, next.length, total),
      );
    },
    [total, validIds],
  );

  const reset = useCallback(() => {
    clearMergedIds();
    setAnnouncement("");
  }, []);

  const isMerged = useCallback((id: string) => merged.has(id), [merged]);

  const nextUnmergedId = useCallback(
    (fromId?: string) => {
      const start = fromId ? ids.indexOf(fromId) + 1 : 0;
      for (let index = 0; index < ids.length; index += 1) {
        const id = ids[(start + index) % ids.length];
        if (!merged.has(id)) return id;
      }
      return undefined;
    },
    [ids, merged],
  );

  return {
    merged,
    total,
    complete: total > 0 && merged.size === total,
    announcement,
    merge,
    reset,
    isMerged,
    nextUnmergedId,
  };
}
