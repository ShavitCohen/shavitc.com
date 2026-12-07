import { describe, expect, test } from "vitest";
import { checkpointFlagLabel } from "@/game/flag-label";
import type { GameLevel } from "@/game/types";

const my6: GameLevel = { level: 1, id: "my6sense", org: "My6Sense", tag: "Level 01" };
const fort: GameLevel = { level: 2, id: "fortscale", org: "Fortscale", tag: "Level 02" };
const tikal: GameLevel = { level: 12, id: "tikal", org: "Tikal", tag: "Level 12" };

describe("checkpointFlagLabel", () => {
  test("falls back to the company name until the logo is ready", () => {
    const none = () => false;
    expect(checkpointFlagLabel({ cue: false, next: fort, previous: my6, logoReady: none })).toEqual({
      text: "Next · Level 02 · Fortscale",
      logoId: null,
    });
    expect(checkpointFlagLabel({ cue: false, previous: tikal, logoReady: none })).toEqual({
      text: "Finish line",
      logoId: null,
    });
    expect(checkpointFlagLabel({ cue: true, next: fort, previous: my6, logoReady: none })).toEqual({
      text: "Checkpoint",
      logoId: null,
    });
  });

  test("drops the company name once the logo can stand in for it", () => {
    const ready = (id: string) => id === "fortscale" || id === "tikal";
    expect(checkpointFlagLabel({ cue: false, next: fort, previous: my6, logoReady: ready })).toEqual({
      text: "Next · Level 02",
      logoId: "fortscale",
    });
    expect(checkpointFlagLabel({ cue: true, next: fort, previous: my6, logoReady: ready })).toEqual({
      text: "Checkpoint",
      logoId: "fortscale",
    });
    expect(checkpointFlagLabel({ cue: false, previous: tikal, logoReady: ready })).toEqual({
      text: "Finish line",
      logoId: "tikal",
    });
  });
});
