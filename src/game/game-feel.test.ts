import { describe, expect, test } from "vitest";
import {
  COYOTE_TIME,
  GROUND_Y,
  JUMP_BUFFER_TIME,
  MAX_SPEED,
  OBSTACLE_SIZE,
  PLAYER_H,
  PLAYER_W,
  PLAYER_X,
  START_SPEED,
  createGame,
  jump,
  releaseJump,
  setViewWidth,
  start,
  step,
  walkOff,
  type Engine,
} from "@/game/engine";
import { OBSTACLE_ART, COIN_ART } from "@/game/sprites";
import { SHAKE_MS, burst, createFx, flashAlpha, markHit, playerDeform, shakeOffset, updateFx } from "@/game/fx";
import { mulberry32 } from "@/game/engine";

const FACTS = Array.from({ length: 12 }, (_, i) => `fact-${i + 1}`);
function run(seed = 1): Engine {
  const g = createGame({ factIds: FACTS, levelCount: 12, seed });
  start(g);
  g.nextSpawnIn = Infinity;
  return g;
}
const apex = (g: Engine) => {
  let top = g.playerY;
  for (let i = 0; i < 240 && !(g.onGround && i > 2); i++) {
    g.nextSpawnIn = Infinity;
    step(g);
    top = Math.min(top, g.playerY);
  }
  return GROUND_Y - PLAYER_H - top;
};

describe("variable jump height", () => {
  test("holding the button gives the full jump", () => {
    const g = run();
    jump(g);
    expect(apex(g)).toBeGreaterThan(90);
  });

  test("an early release gives a shorter jump that still clears the tallest obstacle", () => {
    const held = run();
    jump(held);
    const tap = run();
    jump(tap);
    releaseJump(tap);
    const full = apex(held);
    const short = apex(tap);
    expect(short).toBeLessThan(full - 8);
    expect(short).toBeGreaterThan(OBSTACLE_SIZE.monolith.h + 25);
  });

  test("the longer the button is held, the higher the jump", () => {
    const heights = [0.1, 0.18, 0.26].map((hold) => {
      const g = run();
      jump(g);
      for (let i = 0; i < Math.round(hold / (1 / 120)); i++) step(g);
      releaseJump(g);
      return apex(g);
    });
    expect(heights[0]).toBeLessThan(heights[1]);
    expect(heights[1]).toBeLessThan(heights[2]);
  });

  test("releasing late barely changes the jump", () => {
    const g = run();
    jump(g);
    for (let i = 0; i < 30; i++) step(g); // 0.25 s into the jump
    releaseJump(g);
    expect(apex(g)).toBeGreaterThan(85);
  });
});

describe("jump buffering and coyote time", () => {
  test("a jump pressed just before landing fires on landing", () => {
    const g = run();
    jump(g);
    // Fall until the player is about to land.
    while (!(g.vy > 0 && GROUND_Y - PLAYER_H - g.playerY < (g.vy * JUMP_BUFFER_TIME) / 2)) {
      g.nextSpawnIn = Infinity;
      step(g);
    }
    expect(jump(g)).toBe(false); // in the air: buffered, not a take-off
    let jumped = false;
    for (let i = 0; i < 60 && !jumped; i++) {
      g.nextSpawnIn = Infinity;
      jumped = step(g).jumped;
    }
    expect(jumped).toBe(true);
    expect(g.onGround).toBe(false);
  });

  test("a jump pressed too early is forgotten", () => {
    const g = run();
    jump(g);
    for (let i = 0; i < 12; i++) step(g);
    jump(g); // near the top of the jump, > 0.1 s from landing
    for (let i = 0; i < 400; i++) {
      g.nextSpawnIn = Infinity;
      step(g);
    }
    expect(g.onGround).toBe(true);
  });

  test("a jump still counts shortly after walking off a ledge, but not later", () => {
    const g = run();
    walkOff(g);
    g.playerY -= 80;
    expect(jump(g)).toBe(true);
    const late = run();
    walkOff(late);
    late.playerY -= 80;
    for (let i = 0; i < Math.ceil((COYOTE_TIME + 0.03) / (1 / 120)); i++) step(late);
    expect(late.coyote).toBe(0);
    expect(jump(late)).toBe(false);
  });
});

describe("pacing and fairness", () => {
  test("the speed ramp is gentle: ≤ 1 logical px/s per second, capped at 160", () => {
    const g = run();
    for (let i = 0; i < 120 * 10; i++) {
      g.nextSpawnIn = Infinity;
      g.obstacles = [];
      g.coins = [];
      step(g);
    }
    expect(g.speed - START_SPEED).toBeLessThan(10);
    for (let i = 0; i < 120 * 200; i++) {
      g.nextSpawnIn = Infinity;
      g.obstacles = [];
      g.coins = [];
      step(g);
    }
    expect(g.speed).toBe(MAX_SPEED);
    expect(MAX_SPEED).toBeLessThanOrEqual(160);
  });

  test("hitboxes forgive a graze: clipping an obstacle's corner by a few px is not a hit", () => {
    const g = run();
    const o = OBSTACLE_SIZE.flaky;
    // The player's feet overlap the obstacle's top corner by 3 px.
    g.playerY = GROUND_Y - PLAYER_H;
    g.obstacles.push({ kind: "flaky", x: PLAYER_X + PLAYER_W - 3, y: GROUND_Y - o.h, ...o });
    expect(step(g).hit).toBe(false);
  });

  test("a player who only ever taps (shortest jump) still completes runs, with a ±40 ms window", () => {
    for (const [seed, lead] of [[1, 0.08], [2, 0.1], [3, 0.12], [4, 0.1], [5, 0.08], [6, 0.12]]) {
      const g = createGame({ factIds: FACTS, levelCount: 12, seed });
      start(g);
      setViewWidth(g, 420);
      for (let i = 0; i < 120 * 400 && g.phase === "running"; i++) {
        const next = g.obstacles
          .filter((o) => !OBSTACLE_SIZE[o.kind].flying && o.x + o.w > PLAYER_X)
          .sort((a, b) => a.x - b.x)[0];
        if (next && g.onGround && next.x - (PLAYER_X + PLAYER_W) <= g.speed * lead) {
          jump(g);
          releaseJump(g); // a tap
        } else if (g.onGround) {
          const air = g.speed * 1.2;
          const blocked = g.obstacles.some((o) => o.x + o.w > PLAYER_X && o.x < PLAYER_X + PLAYER_W + air);
          const coin = g.coins.filter((c) => !c.collected && c.x + c.size > PLAYER_X).sort((a, b) => a.x - b.x)[0];
          if (!blocked && coin && coin.y + coin.size < g.playerY + 2 && coin.x - (PLAYER_X + PLAYER_W) <= g.speed * 0.27) {
            jump(g); // a held jump for a high fact
          }
        }
        step(g);
      }
      expect(g.phase, `seed ${seed} lead ${lead}`).toBe("complete");
    }
  });
});

describe("vector sprites", () => {
  test("every obstacle sprite box matches its engine box", () => {
    for (const [kind, size] of Object.entries(OBSTACLE_SIZE)) {
      const art = OBSTACLE_ART[kind as keyof typeof OBSTACLE_ART];
      expect(art, kind).toBeTruthy();
      expect({ w: art.w, h: art.h }, kind).toEqual({ w: size.w, h: size.h });
      expect(art.parts.length).toBeGreaterThan(1);
      for (const part of art.parts) expect(part.d).toMatch(/^M/);
    }
    expect(COIN_ART.w).toBe(24);
  });
});

describe("effects", () => {
  test("a burst spawns particles that fade and are removed", () => {
    const fx = createFx();
    burst(fx, 100, 100, mulberry32(1));
    expect(fx.particles.length).toBeGreaterThan(10);
    for (let i = 0; i < 100; i++) updateFx(fx, 0.02);
    expect(fx.particles).toHaveLength(0);
  });

  test("particles are capped", () => {
    const fx = createFx();
    for (let i = 0; i < 20; i++) burst(fx, 0, 0, mulberry32(i));
    expect(fx.particles.length).toBeLessThanOrEqual(80);
  });

  test("a hit shakes and flashes, then settles", () => {
    const fx = createFx();
    expect(shakeOffset(fx, 1000)).toEqual({ x: 0, y: 0 });
    markHit(fx, 1000);
    expect(flashAlpha(fx, 1010)).toBeGreaterThan(0.3);
    expect(Math.hypot(shakeOffset(fx, 1040).x, shakeOffset(fx, 1040).y)).toBeGreaterThan(0.2);
    expect(shakeOffset(fx, 1000 + SHAKE_MS + 1)).toEqual({ x: 0, y: 0 });
    expect(flashAlpha(fx, 1000 + 400)).toBe(0);
  });

  test("squash and stretch: tall in the air, squat on landing, neutral at rest", () => {
    const fx = createFx();
    expect(playerDeform(fx, { onGround: true, vy: 0 }, 0)).toEqual({ sx: 1, sy: 1 });
    const air = playerDeform(fx, { onGround: false, vy: -389 }, 100);
    expect(air.sy).toBeGreaterThan(1.1);
    expect(air.sx).toBeLessThan(1);
    const land = playerDeform(fx, { onGround: true, vy: 0 }, 500);
    expect(land.sy).toBeLessThan(0.85);
    expect(land.sx).toBeGreaterThan(1);
    expect(playerDeform(fx, { onGround: true, vy: 0 }, 900)).toEqual({ sx: 1, sy: 1 });
  });
});
