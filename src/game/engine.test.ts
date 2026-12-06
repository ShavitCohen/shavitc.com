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
  nextUncollectedIndex,
  obstacleHitbox,
  overlaps,
  pause,
  playerHitbox,
  grantInvuln,
  resetGame,
  resumeFromCheckpoint,
  setViewWidth,
  start,
  step,
  type Engine,
} from "@/game/engine";
import { FACT_RESUME_INVULN_MS } from "@/game/input-lock";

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

  test("running into a ground obstacle ends the attempt", () => {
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

  test("pause stops the simulation and the run timer", () => {
    const g = run();
    pause(g);
    const d = g.distance;
    const t = g.time;
    for (let i = 0; i < 120; i++) step(g);
    expect(g.distance).toBe(d);
    expect(g.time).toBe(t);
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

  test("invulnerability skips an overlapping obstacle, then a later overlap hits", () => {
    const g = run();
    g.nextSpawnIn = Infinity;
    const block = { kind: "monolith" as const, x: PLAYER_X + 2, y: GROUND_Y - OBSTACLE_SIZE.monolith.h, ...OBSTACLE_SIZE.monolith };
    g.obstacles = [block];
    grantInvuln(g, FACT_RESUME_INVULN_MS / 1000);
    const first = step(g);
    expect(first.hit).toBe(false);
    expect(g.phase).toBe("running");
    expect(g.invuln).toBeGreaterThan(0);

    // Window has expired: the same overlap must now end the run.
    g.invuln = 0;
    g.obstacles = [{ ...block, x: PLAYER_X + 2 }];
    g.nextSpawnIn = Infinity;
    const ev = step(g);
    expect(ev.hit).toBe(true);
    expect(g.phase).toBe("over");
  });
});

describe("coins and levels", () => {
  test("a missed fact coin respawns until it is collected", () => {
    const g = run(7);
    g.nextSpawnIn = Infinity;
    g.playerY = -200; // out of reach, so the first coin will be missed
    let first: string | undefined;
    let gone = false;
    let respawned = false;
    for (let i = 0; i < 120 * 80 && !respawned; i++) {
      g.obstacles = [];
      g.nextSpawnIn = Infinity;
      step(g);
      if (!first && g.coins.length) first = g.coins[0].factId;
      if (first && g.coins.length === 0) gone = true;
      if (gone && g.coins.some((c) => c.factId === first)) respawned = true;
    }
    expect(first).toBe(FACTS[0]);
    expect(gone).toBe(true);
    expect(respawned).toBe(true);
    expect(g.phase).toBe("running");
  });

  test("reaching the final level without all facts does not win", () => {
    const g = run();
    g.nextSpawnIn = Infinity;
    g.playerY = -200;
    const runLength = g.levelCount * g.levelLength;
    for (let i = 0; i < 120 * 200 && g.distance < runLength + 800; i++) {
      g.obstacles = [];
      g.nextSpawnIn = Infinity;
      step(g);
    }
    expect(g.distance).toBeGreaterThan(runLength);
    expect(g.levelIndex).toBe(g.levelCount - 1);
    expect(g.runFacts.length).toBeLessThan(FACTS.length);
    expect(g.phase).toBe("running");
    expect(g.speed).toBeLessThanOrEqual(175);
  });

  test("past the last flag, missed facts still come back and the run stays in progress", () => {
    const g = run(7);
    g.nextSpawnIn = Infinity;
    g.playerY = -200;
    const finish = g.levelCount * g.levelLength;
    let seen = false;
    let gone = false;
    let back = false;
    for (let i = 0; i < 120 * 200 && !back; i++) {
      g.obstacles = [];
      g.nextSpawnIn = Infinity;
      step(g);
      if (g.distance < finish) continue;
      if (g.coins.length) seen = true;
      if (seen && g.coins.length === 0) gone = true;
      if (gone && g.coins.length) back = true;
    }
    expect(g.phase).toBe("running");
    expect(g.levelIndex).toBe(g.levelCount - 1);
    expect(g.runFacts.length).toBeLessThan(FACTS.length);
    expect(back).toBe(true);
  });

  test("the run is won on the 12th collection, not at the last flag", () => {
    const g = run();
    g.nextSpawnIn = Infinity;
    for (let i = 0; i < 120 * 200 && g.phase === "running"; i++) {
      g.obstacles = [];
      g.nextSpawnIn = Infinity;
      // Collect whatever is in reach; jump so high coins are reachable.
      if (g.coins.some((c) => c.y + c.size < g.playerY + 2) && g.onGround) jump(g);
      const ev = step(g);
      if (ev.completed) {
        expect(g.runFacts).toHaveLength(FACTS.length);
        expect(new Set(g.runFacts).size).toBe(FACTS.length);
        expect(g.phase).toBe("complete");
        // Winning is tied to the 12th coin, so it can happen before (or after) the finish line.
        return;
      }
    }
    throw new Error("expected the run to be won by collecting all 12 facts");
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

  test("a clean full run that collects every fact lasts about a minute to a minute and a half", () => {
    const g = run();
    for (let i = 0; i < 120 * 200 && g.phase === "running"; i++) {
      g.obstacles = [];
      g.nextSpawnIn = Infinity;
      if (g.coins.some((c) => c.y + c.size < g.playerY + 2) && g.onGround) jump(g);
      step(g);
    }
    expect(g.phase).toBe("complete");
    expect(g.runFacts).toHaveLength(FACTS.length);
    expect(g.time).toBeGreaterThanOrEqual(50);
    expect(g.time).toBeLessThanOrEqual(100);
  });

  test("fixed step is 1/120 s", () => {
    expect(STEP).toBeCloseTo(1 / 120);
  });

  test("passing a flag saves a checkpoint; resume restores it and drops later facts", () => {
    const g = run(3);
    g.nextSpawnIn = Infinity;
    expect(g.checkpoint).toBeNull();
    expect(resumeFromCheckpoint(g)).toBe(false);

    while (g.levelIndex === 0 && g.phase === "running") {
      g.obstacles = [];
      g.nextSpawnIn = Infinity;
      step(g);
    }
    expect(g.levelIndex).toBe(1);
    const cp = g.checkpoint;
    expect(cp).not.toBeNull();
    expect(cp?.levelIndex).toBe(1);
    expect(cp?.distance).toBe(g.levelLength);
    expect(cp?.factIds).toEqual(g.runFacts);
    expect(cp?.nextCoin).toBe(nextUncollectedIndex(g));

    const factsAtFlag = [...g.runFacts];
    const timeAtFlag = g.time;
    const speedAtFlag = g.speed;

    // Run a little past the flag and pretend a later fact was collected.
    for (let i = 0; i < 120 * 2 && g.phase === "running"; i++) {
      g.obstacles = [];
      g.nextSpawnIn = Infinity;
      step(g);
    }
    g.runFacts.push("fact-99");
    const laterCoin = g.nextCoin;

    expect(resumeFromCheckpoint(g)).toBe(true);
    expect(g.phase).toBe("running");
    expect(g.levelIndex).toBe(1);
    expect(g.distance).toBe(g.levelLength);
    expect(g.time).toBe(timeAtFlag);
    expect(g.speed).toBe(speedAtFlag);
    expect(g.runFacts).toEqual(factsAtFlag);
    expect(g.runFacts).not.toContain("fact-99");
    expect(g.obstacles).toEqual([]);
    expect(g.coins).toEqual([]);
    expect(g.onGround).toBe(true);
    expect(g.nextCoin).toBe(cp?.nextCoin);
    expect(g.nextCoin).toBeLessThanOrEqual(laterCoin);

    // The first post-checkpoint coin can spawn again and be collected.
    const upcoming = g.nextCoin;
    if (upcoming < FACTS.length) {
      g.nextSpawnIn = Infinity;
      for (let i = 0; i < 120 * 30 && g.phase === "running" && !g.runFacts.includes(FACTS[upcoming]); i++) {
        g.obstacles = [];
        g.nextSpawnIn = Infinity;
        // Pull coins onto the player so collection is guaranteed once spawned.
        for (const ev = step(g); ev.collected.length; ) break;
        for (const c of g.coins) c.x = PLAYER_X;
      }
      // If we got a spawn, a follow-up step at the player collects it.
      g.obstacles = [];
      g.nextSpawnIn = Infinity;
      for (const c of g.coins) c.x = PLAYER_X;
      step(g);
      if (g.coins.length || g.runFacts.includes(FACTS[upcoming])) {
        expect(g.runFacts.includes(FACTS[upcoming]) || g.coins.some((c) => c.factId === FACTS[upcoming])).toBe(true);
      }
    }
  });

  test("resetGame clears the checkpoint and starts at level 01", () => {
    const g = run();
    g.nextSpawnIn = Infinity;
    while (g.levelIndex === 0 && g.phase === "running") {
      g.obstacles = [];
      g.nextSpawnIn = Infinity;
      step(g);
    }
    expect(g.checkpoint).not.toBeNull();
    resetGame(g, 1);
    expect(g.checkpoint).toBeNull();
    expect(g.levelIndex).toBe(0);
    expect(g.distance).toBe(0);
    expect(g.time).toBe(0);
    expect(g.runFacts).toEqual([]);
  });
});

describe("fairness and spawning", () => {
  /** A simple player: jump just before a ground obstacle, stay down for a pager. */
  function botRun(seed: number, viewW: number, lead = 0.15): Engine {
    const g = run(seed);
    setViewWidth(g, viewW);
    for (let i = 0; i < 120 * 400 && g.phase === "running"; i++) {
      const next = g.obstacles
        .filter((o) => !OBSTACLE_SIZE[o.kind].flying && o.x + o.w > PLAYER_X)
        .sort((a, b) => a.x - b.x)[0];
      if (next && g.onGround && next.x - (PLAYER_X + PLAYER_W) <= g.speed * lead) jump(g);
      else if (g.onGround) {
        // Only jump for a high fact when the jump's air time is clear, so a
        // coin pickup cannot throw the bot into a pager or a late landing.
        const air = g.speed * 1.2;
        const blocked = g.obstacles.some(
          (o) => o.x + o.w > PLAYER_X && o.x < PLAYER_X + PLAYER_W + air,
        );
        const coin = g.coins.filter((c) => !c.collected && c.x + c.size > PLAYER_X).sort((a, b) => a.x - b.x)[0];
        if (
          !blocked &&
          coin &&
          coin.y + coin.size < g.playerY + 2 &&
          coin.x - (PLAYER_X + PLAYER_W) <= g.speed * (lead + 0.12)
        ) {
          jump(g);
        }
      }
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
    const runLength = g.levelCount * g.levelLength;
    for (let i = 0; i < 120 * 200 && g.phase === "running" && g.distance < runLength + 400; i++) {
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
