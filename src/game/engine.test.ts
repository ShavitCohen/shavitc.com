import { describe, expect, test } from "vitest";
import {
  GROUND_Y,
  OBSTACLE_SIZE,
  PLAYER_H,
  PLAYER_W,
  PLAYER_X,
  STEP,
  createGame,
  jump,
  obstacleHitbox,
  overlaps,
  pause,
  playerHitbox,
  setViewWidth,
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
    const size = OBSTACLE_SIZE.monolith;
    const o = obstacleHitbox({ kind: "monolith", x: 100, y: 100, ...size });
    expect(o.w).toBeLessThan(size.w);
  });

  test("running into a ground obstacle ends the run (one life)", () => {
    const g = run();
    g.nextSpawnIn = Infinity;
    g.obstacles.push({ kind: "monolith", x: PLAYER_X + 2, y: GROUND_Y - OBSTACLE_SIZE.monolith.h, ...OBSTACLE_SIZE.monolith });
    const ev = step(g);
    expect(ev.hit).toBe(true);
    expect(g.phase).toBe("over");
  });

  test("jumping over a ground obstacle avoids it", () => {
    const g = run();
    g.nextSpawnIn = Infinity;
    jump(g);
    g.obstacles.push({ kind: "flaky", x: PLAYER_X + PLAYER_W + 15, y: GROUND_Y - OBSTACLE_SIZE.flaky.h, ...OBSTACLE_SIZE.flaky });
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

describe("fairness and spawning", () => {
  /** A simple player: jump just before a ground obstacle, stay down for a pager. */
  function botRun(seed: number, viewW: number, lead = 0.15): Engine {
    const g = run(seed);
    setViewWidth(g, viewW);
    for (let i = 0; i < 120 * 200 && g.phase === "running"; i++) {
      const next = g.obstacles
        .filter((o) => !OBSTACLE_SIZE[o.kind].flying && o.x + o.w > PLAYER_X)
        .sort((a, b) => a.x - b.x)[0];
      if (next && g.onGround && next.x - (PLAYER_X + PLAYER_W) <= g.speed * lead) jump(g);
      step(g);
    }
    return g;
  }

  test("a run is beatable at several seeds and widths (pagers pass under a standing player)", () => {
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
      for (const viewW of [320, 420, 560]) {
        const g = botRun(seed, viewW);
        expect(g.phase, `seed ${seed} width ${viewW}`).toBe("complete");
      }
    }
  });

  test("the jump timing window is forgiving (±50 ms around the ideal)", () => {
    for (const lead of [0.1, 0.15, 0.2]) {
      for (const seed of [11, 12, 13]) {
        expect(botRun(seed, 420, lead).phase, `lead ${lead} seed ${seed}`).toBe("complete");
      }
    }
  });

  test("obstacles never spawn on top of a level flag", () => {
    const g = run(5);
    const seen: number[] = [];
    let count = 0;
    for (let i = 0; i < 120 * 200 && g.phase === "running"; i++) {
      step(g);
      if (g.obstacles.length > count || (g.obstacles.length && g.obstacles[g.obstacles.length - 1].x > g.viewW + 9)) {
        const o = g.obstacles[g.obstacles.length - 1];
        if (o.x > g.viewW) seen.push(g.distance - PLAYER_X + o.x);
      }
      count = g.obstacles.length;
      g.obstacles = g.obstacles.filter((o) => o.x > PLAYER_X + 200); // never collide; we only watch spawns
    }
    expect(seen.length).toBeGreaterThan(10);
    for (const w of seen) {
      const n = Math.round(w / g.levelLength);
      if (n >= 1) expect(Math.abs(w - n * g.levelLength)).toBeGreaterThanOrEqual(59);
    }
  });

  test("a standing player passes under a pager", () => {
    const g = run();
    g.nextSpawnIn = Infinity;
    const size = OBSTACLE_SIZE.pager;
    g.obstacles.push({ kind: "pager", x: PLAYER_X + PLAYER_W + 20, y: GROUND_Y - PLAYER_H - 10 - size.h, ...size });
    for (let i = 0; i < 240; i++) {
      g.nextSpawnIn = Infinity;
      expect(step(g).hit).toBe(false);
    }
  });

  test("obstacles and coins enter at the visible right edge, not half way in", () => {
    for (const viewW of [320, 520, 700]) {
      const g = run();
      setViewWidth(g, viewW);
      g.nextSpawnIn = 0;
      g.distance = 480 - (viewW - PLAYER_X); // the first coin is due now
      step(g);
      const dx = g.speed * STEP;
      expect(g.obstacles[0].x).toBeCloseTo(g.viewW + 10 - dx, 5);
      expect(g.coins[0].x).toBeCloseTo(g.viewW + 10 - dx, 5);
    }
  });
});
