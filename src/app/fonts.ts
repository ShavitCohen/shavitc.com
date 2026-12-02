import { Anybody, Inter_Tight, Silkscreen } from "next/font/google";

/** Display: the name, level titles and section titles. Width is animated per role in CSS. */
export const anybody = Anybody({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-display",
  // Swap, not optional: first-time visitors must get the display face (next/font adds size-adjusted fallbacks, so CLS stays ~0).
  display: "swap",
  preload: true,
});

/** Body copy. */
export const interTight = Inter_Tight({
  subsets: ["latin"],
  variable: "--font-body",
  display: "swap",
  preload: false,
});

/** Game HUD labels only (level tags, kickers). */
export const silkscreen = Silkscreen({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-pixel",
  display: "swap",
  preload: false,
});
