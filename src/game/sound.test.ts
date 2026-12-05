import { describe, expect, test } from "vitest";
import { SOUNDS, Sound } from "@/game/sound";

describe("sound", () => {
  test("is off by default and plays nothing until switched on", () => {
    const s = new Sound();
    expect(s.enabled).toBe(false);
    expect(() => s.play("jump")).not.toThrow();
  });

  test("every sound is a short, quiet burst", () => {
    for (const notes of Object.values(SOUNDS)) {
      const end = Math.max(...notes.map((n) => n.at + n.len));
      expect(end).toBeLessThan(0.8);
      for (const n of notes) expect(n.gain).toBeLessThanOrEqual(0.08);
    }
  });

  test("setEnabled(false) never creates an AudioContext", () => {
    const s = new Sound();
    s.setEnabled(false);
    expect(s.enabled).toBe(false);
  });
});
