"use client";

import { useCallback, useMemo, useState, useSyncExternalStore } from "react";
import {
  clearMergedIds,
  readMergedIds,
  snapshotMerged,
  subscribeMerged,
  writeMergedIds,
} from "@/lib/storage";

export type MergeProgressOptions = {
  orgById?: Readonly<Record<string, string>>;
  liveMerged?: string;
  liveComplete?: string;
};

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

function interpolate(template: string, vars: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => vars[key] ?? "");
}

export function useMergeProgress(
  ids: readonly string[],
  options: MergeProgressOptions = {},
): MergeProgress {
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
  const orgById = options.orgById;
  const liveMerged = options.liveMerged;
  const liveComplete = options.liveComplete;

  const merge = useCallback(
    (id: string) => {
      if (!validIds.has(id)) return;
      const current = readMergedIds(validIds);
      if (current.includes(id)) return;
      const next = [...current, id];
      writeMergedIds(next);
      const org = orgById?.[id] ?? id;
      if (next.length === total && liveComplete) {
        setAnnouncement(interpolate(liveComplete, { total: String(total) }));
      } else if (liveMerged) {
        setAnnouncement(
          interpolate(liveMerged, {
            org,
            n: String(next.length),
            total: String(total),
          }),
        );
      }
    },
    [liveComplete, liveMerged, orgById, total, validIds],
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
