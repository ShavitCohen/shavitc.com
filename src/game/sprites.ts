/**
 * Pixel sprites for Player 1 Run, as string grids (same idea as PixelSprite.tsx).
 * Letters are palette slots, resolved to theme.css custom properties at start-up,
 * so no colour literal lives here (theme.test.ts enforces that).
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

/** Grid letter → slot. */
export const LETTERS: Record<string, Slot> = {
  k: "paper", // light outline so Player 1 reads on the night background
  s: "paper",
  g: "acid",
  o: "acid",
  w: "paper",
  d: "dark",
  e: "edge",
};

export const PLAYER_RUN = [
  [
    "....kkkk....",
    "...kssssk...",
    "...kskksk...",
    "....ssss....",
    "..gggggggg..",
    ".s.gggggg.s.",
    "....k..k....",
    "...kk..kk...",
  ],
  [
    "....kkkk....",
    "...kssssk...",
    "...kskksk...",
    "....ssss....",
    "..gggggggg..",
    ".s.gggggg.s.",
    "...k....k...",
    "..kk.....kk.",
  ],
] as const;

export const PLAYER_JUMP = [
  "....kkkk....",
  "...kssssk...",
  "...kskksk...",
  "....ssss....",
  "s.gggggggg.s",
  "..gggggggg..",
  "...k....k...",
  "..kk....kk..",
] as const;

export const OBSTACLES = {
  monolith: [
    "......ww...",
    "......www..",
    "......w....",
    "...eeeeee..",
    "...edddde..",
    "...edkdde..",
    "..eeeeeeee.",
    "..edddddde.",
    "..eddkddde.",
    "..eddddkde.",
    ".eeeeeeeeee",
    ".edddddddde",
    ".edkdddddde",
    ".eddddddkde",
    ".eeeeeeeeee",
  ],
  flaky: [
    "...eeee...",
    "...e..e...",
    "...e..e...",
    "..e....e..",
    "..e....e..",
    ".e..oo..e.",
    ".e.oooo.e.",
    "eooooooooe",
    "eooooooooe",
    "eeeeeeeeee",
  ],
  conflict: [
    "eee.....eee",
    ".eee...eee.",
    "..eee.eee..",
    "...eeeee...",
    "....eee....",
    "...eeeee...",
    "..eee.eee..",
    ".eee...eee.",
    "eee.....eee",
  ],
  debt: [
    "....eeeeee....",
    "....ewwwwe....",
    "....ewkkwe....",
    ".eeeeeeeeeeee.",
    ".ewwwwkkwwwwe.",
    ".ewwwwkkwwwwe.",
    "eeeeeeeeeeeeee",
    "ewwwwwwkkwwwwe",
    "ewwwwwwkkwwwwe",
    "eeeeeeeeeeeeee",
  ],
  creep: [
    "....eeeeee....",
    "..eeoooooee...",
    ".eooooooooee..",
    "eooewwoewwooe.",
    "eooewkoewkooe.",
    "eooooooooooooe",
    ".eeeeeeeeeeee.",
  ],
  pager: [
    "..e....e..",
    "..ee..ee..",
    ".eeeeeeee.",
    "eeoeeeeoee",
    "eeeeeeeeee",
    ".ee.ee.ee.",
  ],
} as const;

export const COIN = [
  "..oooo..",
  ".oooooo.",
  "oookkooo",
  "ookkkkoo",
  "ookkkkoo",
  "oookkooo",
  ".oooooo.",
  "..oooo..",
] as const;

export const FLAG = [
  "kwwwww.",
  "kwwwwww",
  "kwowwww",
  "kwwwww.",
  "k......",
  "k......",
  "k......",
  "k......",
  "k......",
  "k......",
  "k......",
  "k......",
  "k......",
] as const;
