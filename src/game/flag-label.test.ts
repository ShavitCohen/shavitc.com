import { describe, expect, test } from "vitest";
import { checkpointFlagLabel, checkpointPlateSize, fitCheckpointPlate, PLATE_MIN_CSS, LABEL_INSET_CSS } from "@/game/flag-label";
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

describe("fitCheckpointPlate", () => {
  test("keeps a wide desktop plate unchanged when the label already fits", () => {
    const fitted = fitCheckpointPlate({
      boxW: 200,
      minBoxW: 80,
      right: 1037,
      labelW: 110,
      gap: 6,
      inset: LABEL_INSET_CSS,
    });
    expect(fitted.boxW).toBe(200);
    expect(fitted.textX).toBe(200 * -1 + 1037 - 6);
  });

  test("shrinks a wide plate at 390 so the leading N of NEXT stays on-screen", () => {
    // 390 CSS-px canvas, dpr 2, pole around 58% of the view, 200 CSS-px plate,
    // ~110 CSS-px "NEXT · LEVEL 09" — the case that clipped Fortscale and Elementor.
    const right = Math.round(0.58 * 780);
    const labelW = 220;
    const gap = 12;
    const inset = LABEL_INSET_CSS * 2;
    const fitted = fitCheckpointPlate({
      boxW: 400,
      minBoxW: 160,
      right,
      labelW,
      gap,
      inset,
    });
    expect(fitted.boxW).toBeLessThan(400);
    expect(fitted.textX - labelW).toBeGreaterThanOrEqual(inset);
    expect(fitted.textX).toBeLessThanOrEqual(right - fitted.boxW - gap);
  });

  test("clamps the label in-view when the flag is too far left for both to fit", () => {
    const fitted = fitCheckpointPlate({
      boxW: 400,
      minBoxW: 160,
      right: 150,
      labelW: 220,
      gap: 12,
      inset: 16,
    });
    expect(fitted.boxW).toBe(160);
    expect(fitted.textX - 220).toBe(16);
  });
});
