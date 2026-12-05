import { describe, expect, test } from "vitest";
import { previewRequested, resolveGameGate } from "@/game/gate";
import { parseGameFacts, hasPlaceholders, GameContentError } from "@/game/parse-game";
import rawGame from "../../content/game.json";

describe("game feature gating", () => {
  test("production build: hidden while the switch is off, even with ?game=1", () => {
    expect(resolveGameGate({ switchOn: false, vercelEnv: "production", hasPlaceholderFacts: false })).toEqual({
      render: false,
      previewOnly: false,
    });
  });

  test("production build: hidden while any fact is a placeholder, even if the switch is on", () => {
    expect(resolveGameGate({ switchOn: true, vercelEnv: "production", hasPlaceholderFacts: true }).render).toBe(false);
  });

  test("production build: shown when the switch is on and facts are real", () => {
    expect(resolveGameGate({ switchOn: true, vercelEnv: "production", hasPlaceholderFacts: false })).toEqual({
      render: true,
      previewOnly: false,
    });
  });

  test("preview / local builds: shown by default while the switch is off (no ?game=1 needed)", () => {
    for (const env of ["preview", "development", undefined]) {
      expect(resolveGameGate({ switchOn: false, vercelEnv: env, hasPlaceholderFacts: true })).toEqual({
        render: true,
        previewOnly: true,
      });
    }
  });

  test("previewRequested reads ?game=1", () => {
    expect(previewRequested("?game=1")).toBe(true);
    expect(previewRequested("?x=2&game=1")).toBe(true);
    expect(previewRequested("?game=0")).toBe(false);
    expect(previewRequested("")).toBe(false);
  });
});

describe("game content", () => {
  test("content/game.json has 12 real personal facts, in intimate order, with no placeholders", () => {
    const facts = parseGameFacts(rawGame);
    expect(facts).toHaveLength(12);
    expect(hasPlaceholders(facts)).toBe(false);
    expect(facts[0].text).toBe("I've worked remotely since 2020.");
    expect(facts[11].text).toMatch(/spiritual/i);
    expect(facts.map((f) => f.id)).toEqual(Array.from({ length: 12 }, (_, i) => `fact-${String(i + 1).padStart(2, "0")}`));
    for (const f of facts) {
      if (f.toast) expect(f.toast.length).toBeLessThan(f.text.length);
    }
  });

  test("rejects media without alt text and unknown media types", () => {
    expect(() =>
      parseGameFacts({ facts: [{ id: "a", text: "t", placeholder: false, media: { type: "image", src: "/x.webp" } }] }),
    ).toThrow(GameContentError);
    expect(() =>
      parseGameFacts({ facts: [{ id: "a", text: "t", placeholder: false, media: { type: "gif", src: "/x", alt: "a" } }] }),
    ).toThrow(GameContentError);
  });
});
