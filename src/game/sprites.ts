/**
 * Vector art for Player 1 Run: SVG path data, drawn with Path2D at any scale or
 * device pixel ratio. Each sprite lives in a box measured in logical pixels (the same
 * size as its obstacle's box in engine.ts), so there is no scaling or smoothing step.
 * Slots resolve to theme.css custom properties at start-up, so no colour literal
 * lives here (theme.test.ts enforces that).
 */
export type Slot = "ink" | "paper" | "acid" | "edge" | "dark" | "darker" | "sky";

export const SLOT_VARS: Record<Slot, string> = {
  ink: "--ink",
  paper: "--grey-100",
  acid: "--acid",
  edge: "--grey-500",
  dark: "--grey-700",
  darker: "--grey-800",
  sky: "--night",
};

/** One path of a sprite. A stroke-only part has no fill. Dots are zero-length round-capped lines. */
export type Part = { d: string; fill?: Slot; stroke?: Slot; sw?: number };
export type VectorSprite = { w: number; h: number; parts: readonly Part[] };

const E = "edge" as const;
const D = "dark" as const;
const P = "paper" as const;
const A = "acid" as const;

export const OBSTACLE_ART = {
  // A stepped legacy server stack, still smoking.
  monolith: {
    w: 33,
    h: 45,
    parts: [
      { d: "M1 44V31.5h31V44z", fill: D, stroke: E, sw: 1.6 },
      { d: "M5 31.5V18h23v13.5z", fill: D, stroke: E, sw: 1.6 },
      { d: "M10 18V9.5h13V18z", fill: D, stroke: E, sw: 1.6 },
      { d: "M6 37h4M12 37h2M19 37h3M10 24h3M17 24h6M14 13.5h5", stroke: P, sw: 1.8 },
      { d: "M26.5 37h.01M24.5 24h.01", stroke: A, sw: 2.6 },
      { d: "M19 8c-2.6-2 2.6-3.2 0-5.6M14 8c-1.6-1.4 1.6-2.2 0-3.8", stroke: E, sw: 1.4 },
    ],
  },
  // A lab flask whose contents pass, then fail, then pass.
  flaky: {
    w: 30,
    h: 30,
    parts: [
      { d: "M11.5 1.5h7v8.5l9 15.5c1.2 2.2-.2 3.3-2 3.3H4.5c-1.8 0-3.2-1.1-2-3.3l9-15.5z", fill: D, stroke: E, sw: 1.6 },
      { d: "M6.4 20.5h17.2l3.9 5.4c.9 1.4.3 2.6-1.7 2.6H4.2c-2 0-2.6-1.2-1.7-2.6z", fill: A },
      { d: "M12 16.5h.01M17.5 13.5h.01M15 24h.01", stroke: P, sw: 2.2 },
      { d: "M13.5 1.5h3", stroke: P, sw: 1.8 },
    ],
  },
  // Two branches that cannot both win.
  conflict: {
    w: 33,
    h: 27,
    parts: [
      { d: "M3.5 3.5L29.5 23.5M29.5 3.5L3.5 23.5", stroke: E, sw: 5.4 },
      { d: "M3.5 3.5L29.5 23.5M29.5 3.5L3.5 23.5", stroke: D, sw: 2.4 },
      { d: "M16.5 13.5h.01", stroke: P, sw: 3.4 },
    ],
  },
  // A stack of ledgers, with interest.
  debt: {
    w: 42,
    h: 30,
    parts: [
      { d: "M12 1.5h18v8H12z", fill: D, stroke: E, sw: 1.6 },
      { d: "M5 11h32v8.5H5z", fill: D, stroke: E, sw: 1.6 },
      { d: "M1.5 21h39v7.5h-39z", fill: D, stroke: E, sw: 1.6 },
      { d: "M17 5.5h8M10 15.2h22M6 24.8h26", stroke: P, sw: 1.6 },
      { d: "M35.5 24.8h.01", stroke: A, sw: 3 },
    ],
  },
  // A blob that keeps growing. Googly eyes.
  creep: {
    w: 42,
    h: 21,
    parts: [
      { d: "M1.5 19.5C1.5 8.5 9.5 1.5 21 1.5s19.5 7 19.5 18l-4.2-2.6-4.8 2.6-4.5-2.6-5 2.6-5-2.6-4.5 2.6-4.8-2.6z", fill: A },
      { d: "M14.5 10.5h.01M27.5 10.5h.01", stroke: P, sw: 6.4 },
      { d: "M15.8 11.2h.01M28.8 11.2h.01", stroke: "ink", sw: 3 },
    ],
  },
  // A 3 a.m. pager, hovering.
  pager: {
    w: 30,
    h: 18,
    parts: [
      { d: "M7 4.5V1.2M23 4.5V1.2", stroke: E, sw: 1.6 },
      { d: "M3 4.5h24a1.5 1.5 0 0 1 1.5 1.5v9.5a1.5 1.5 0 0 1-1.5 1.5H3a1.5 1.5 0 0 1-1.5-1.5V6A1.5 1.5 0 0 1 3 4.5z", fill: D, stroke: E, sw: 1.6 },
      { d: "M6 8h18v4.4H6z", fill: A },
      { d: "M8 15.2h.01M12 15.2h.01M16 15.2h.01", stroke: P, sw: 1.8 },
    ],
  },
} as const satisfies Record<string, VectorSprite>;

/** A fact dot: a spark in a lime coin. 24 × 24. */
export const COIN_ART: VectorSprite = {
  w: 24,
  h: 24,
  parts: [
    { d: "M12 1a11 11 0 1 0 .01 0z", fill: A },
    { d: "M12 4.2a7.8 7.8 0 1 0 .01 0z", stroke: "ink", sw: 1.2 },
    { d: "M12 6.4l1.7 4 4 1.6-4 1.6-1.7 4-1.7-4-4-1.6 4-1.6z", fill: "ink" },
  ],
};
