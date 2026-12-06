import { describe, expect, test } from "vitest";
import { END_INPUT_LOCK_MS, FACT_CARD_GRACE_MS, FACT_RESUME_INVULN_MS, inputLocked } from "@/game/input-lock";

describe("input locks", () => {
  test("fact-panel grace, resume invulnerability, and end-screen lock are the agreed lengths", () => {
    expect(FACT_CARD_GRACE_MS).toBe(200);
    expect(FACT_RESUME_INVULN_MS).toBe(500);
    expect(END_INPUT_LOCK_MS).toBe(600);
  });

  test("inputLocked is true only until the deadline", () => {
    expect(inputLocked(1000, 0)).toBe(false);
    expect(inputLocked(1000, 1000)).toBe(false);
    expect(inputLocked(999, 1000)).toBe(true);
    expect(inputLocked(1200, 1000 + FACT_CARD_GRACE_MS)).toBe(false);
    expect(inputLocked(1599, 1000 + END_INPUT_LOCK_MS)).toBe(true);
    expect(inputLocked(1600, 1000 + END_INPUT_LOCK_MS)).toBe(false);
  });
});
