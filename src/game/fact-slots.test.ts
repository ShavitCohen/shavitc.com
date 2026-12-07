import { describe, expect, test } from "vitest";
import { gameFacts } from "@/game/facts-data";
import { FACT_SLOT_COUNT, padSlot } from "@/game/fact-slots";

describe("fact slots", () => {
  test("the published slot count matches the real fact list", () => {
    expect(FACT_SLOT_COUNT).toBe(gameFacts.length);
    expect(padSlot(0)).toBe("00");
    expect(padSlot(FACT_SLOT_COUNT)).toBe("12");
  });
});
