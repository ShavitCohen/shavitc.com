import { uiStrings } from "@/content/site";

export { formatYears } from "@/content/format-years";

/** "Level 07": two digits so the HUD and flags line up. */
export function formatLevel(n: number): string {
  return uiStrings.levelLabel.replace("{n}", String(n).padStart(2, "0"));
}
