import { describe, expect, test } from "vitest";
import {
  GROUND_Y,
  PLAYER_H,
  PLAYER_X,
  STEP,
  createGame,
  jump,
  obstacleHitbox,
  overlaps,
  pause,
  playerHitbox,
  start,
  step,
  type Engine,
} from "@/game/engine";

const FACTS = Array.from({ length: 12 }, (_, i) => `fact-${String(i + 1).padStart(2, "0")}`);

function run(seed = 1): Engine {
  const g = createGame({ factIds: FACTS, levelCount: 12, seed });
  start(g);
  return g;
}

describe("collision", () => {
  test("overlaps detects intersecting and separated rects", () => {
    expect(overlaps({ x: 0, y: 0, w: 10, h: 10 }, { x: 5, y: 5, w: 10, h: 10 })).toBe(true);
    expect(overlaps({ x: 0, y: 0, w: 10, h: 10 }, { x: 10, y: 0, w: 10, h: 10 })).toBe(false);
    expect(overlaps({ x: 0, y: 0, w: 10, h: 10 }, { x: 0, y: 20, w: 10, h: 10 })).toBe(false);
  });

  test("hitboxes are inset from the art so near misses are fair", () => {
    const g = run();
    const p = playerHitbox(g);
    expect(p.x).toBeGreaterThan(PLAYER_X);
    const o = obstacleHitbox({ kind: "monolith", x: 100, y: 100, w: 11, h: 15 });
    expect(o.w).toBeLessThan(11);
  });

  test("running into a ground obstacle ends the run (one life)", () => {
    const g = run();
    g.nextSpawnIn = Infinity;
    g.obstacles.push({ kind: "monolith", x: PLAYER_X + 2, y: GROUND_Y - 15, w: 11, h: 15 });
    const ev = step(g);
    expect(ev.hit).toBe(true);
    expect(g.phase).toBe("over");
  });

  test("jumping over a ground obstacle avoids it", () => {
    const g = run();
    g.nextSpawnIn = Infinity;
    jump(g);
    g.obstacles.push({ kind: "flaky", x: PLAYER_X + 30, y: GROUND_Y - 10, w: 10, h: 10 });
    let hit = false;
    for (let i = 0; i < 240; i++) {
      g.nextSpawnIn = Infinity;
      hit ||= step(g).hit;
    }
    expect(hit).toBe(false);
    expect(g.obstacles).toHaveLength(0); // passed the player and left the world
  });

  test("pause stops the simulation", () => {
    const g = run();
    pause(g);
    const d = g.distance;
    for (let i = 0; i < 120; i++) step(g);
    expect(g.distance).toBe(d);
  });

  test("a jump returns to the ground", () => {
    const g = run();
    g.nextSpawnIn = Infinity;
    jump(g);
    expect(g.onGround).toBe(false);
    for (let i = 0; i < 240; i++) {
      g.nextSpawnIn = Infinity;
      step(g);
    }
    expect(g.onGround).toBe(true);
    expect(g.playerY).toBe(GROUND_Y - PLAYER_H);
  });
});

describe("coins and levels", () => {
  test("each fact has exactly one coin across a full run", () => {
    const g = run(7);
    const spawned = new Set<string>();
    for (let i = 0; i < 120 * 200 && g.phase === "running"; i++) {
      g.obstacles = [];
      g.nextSpawnIn = Infinity;
      step(g);
      g.coins.forEach((c) => spawned.add(c.factId));
      g.runFacts.forEach((f) => spawned.add(f));
    }
    expect([...spawned].sort()).toEqual([...FACTS].sort());
    expect(g.phase).toBe("complete");
  });

  test("levels advance oldest → newest and stop at the last level", () => {
    const g = run();
    const seen: number[] = [g.levelIndex];
    for (let i = 0; i < 120 * 200 && g.phase === "running"; i++) {
      g.obstacles = [];
      g.nextSpawnIn = Infinity;
      const ev = step(g);
      if (ev.levelChanged) seen.push(g.levelIndex);
    }
    expect(seen).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  });

  test("a clean full run lasts 60–90 s", () => {
    const g = run();
    for (let i = 0; i < 120 * 200 && g.phase === "running"; i++) {
      g.obstacles = [];
      g.nextSpawnIn = Infinity;
      step(g);
    }
    expect(g.time).toBeGreaterThanOrEqual(60);
    expect(g.time).toBeLessThanOrEqual(90);
  });

  test("fixed step is 1/120 s", () => {
    expect(STEP).toBeCloseTo(1 / 120);
  });
});
