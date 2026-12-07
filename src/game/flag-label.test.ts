import { describe, expect, test } from "vitest";
import { checkpointFlagLabel, checkpointPlateSize, PLATE_MIN_CSS } from "@/game/flag-label";
import type { GameLevel } from "@/game/types";

const my6: GameLevel = { level: 1, id: "my6sense", org: "My6Sense", tag: "Level 01" };
const fort: GameLevel = { level: 2, id: "fortscale", org: "Fortscale", tag: "Level 02" };
const hp: GameLevel = { level: 3, id: "hp-sitescope", org: "HP SiteScope", tag: "Level 03" };
const tikal: GameLevel = { level: 12, id: "tikal", org: "Tikal", tag: "Level 12" };
const FLAG_H = 13 * 3;

describe("checkpointFlagLabel", () => {
  test("falls back to the company name until the logo is ready", () => {
    const none = () => false;
    expect(checkpointFlagLabel({ cue: false, next: fort, previous: my6, logoReady: none })).toEqual({
      text: "Next · Level 02 · Fortscale",
      logoId: null,
      nameUnderLogo: null,
    });
    expect(checkpointFlagLabel({ cue: false, previous: tikal, logoReady: none })).toEqual({
      text: "Finish line",
      logoId: null,
      nameUnderLogo: null,
    });
    expect(checkpointFlagLabel({ cue: true, next: fort, previous: my6, logoReady: none })).toEqual({
      text: "Checkpoint",
      logoId: null,
      nameUnderLogo: null,
    });
  });

  test("drops the company name once the logo can stand in for it", () => {
    const ready = (id: string) => id === "fortscale" || id === "tikal";
    expect(checkpointFlagLabel({ cue: false, next: fort, previous: my6, logoReady: ready })).toEqual({
      text: "Next · Level 02",
      logoId: "fortscale",
      nameUnderLogo: null,
    });
    expect(checkpointFlagLabel({ cue: true, next: fort, previous: my6, logoReady: ready })).toEqual({
      text: "Checkpoint",
      logoId: "fortscale",
      nameUnderLogo: null,
    });
    expect(checkpointFlagLabel({ cue: false, previous: tikal, logoReady: ready })).toEqual({
      text: "Finish line",
      logoId: "tikal",
      nameUnderLogo: null,
    });
  });

  test("keeps a short name under a symbol mark such as HP", () => {
    const ready = (id: string) => id === "hp-sitescope";
    expect(checkpointFlagLabel({ cue: false, next: hp, previous: fort, logoReady: ready })).toEqual({
      text: "Next · Level 03",
      logoId: "hp-sitescope",
      nameUnderLogo: "HP",
    });
  });
});

describe("checkpointPlateSize", () => {
  test("uses the world scale and a CSS-pixel minimum", () => {
    // Desktop-like: ~2.5 CSS px per logical px, dpr 1.
    const desktop = checkpointPlateSize(2.56, 1, FLAG_H);
    expect(desktop.height).toBeGreaterThanOrEqual(Math.round(FLAG_H * 2.56 * 0.7));
    expect(desktop.height).toBeGreaterThanOrEqual(PLATE_MIN_CSS);

    // Phone-like: scale may be smaller, so the CSS minimum applies.
    const phone = checkpointPlateSize(1.15, 2, FLAG_H);
    expect(phone.height).toBe(PLATE_MIN_CSS * 2);
  });
});
