/**
 * Player 1 Run engine: pure game logic (no DOM), stepped at a fixed timestep.
 * Units are "logical pixels"; one sprite pixel is SPRITE_PX logical pixels, and the
 * renderer scales the world up to fit the stage. One life, like the Chrome dino.
 */
export const WORLD_W = 320;
export const WORLD_H = 180;
export const GROUND_Y = 150; // top of the ground line
export const STEP = 1 / 120;

export const PLAYER_X = 40;
/** Logical pixels per sprite pixel. */
export const SPRITE_PX = 3;
export const PLAYER_W = 12 * SPRITE_PX;
export const PLAYER_H = 8 * SPRITE_PX;
export const COIN_SIZE = 8 * SPRITE_PX;
const GRAVITY = 815;
const JUMP_VELOCITY = -389; // apex ≈ 93 px, air time ≈ 0.95 s

export const START_SPEED = 100; // logical px/s
export const MAX_SPEED = 175;
const SPEED_ACCEL = 1.1; // logical px/s gained per second

export type ObstacleKind = "monolith" | "flaky" | "conflict" | "debt" | "creep" | "pager";

export type Obstacle = {
  kind: ObstacleKind;
  x: number;
  y: number; // top
  w: number;
  h: number;
};

export type Coin = {
  factId: string;
  x: number;
  y: number; // top
  size: number;
  collected: boolean;
};

export type Rect = { x: number; y: number; w: number; h: number };

export type Phase = "ready" | "running" | "paused" | "over" | "complete";

export type GameState = {
  phase: Phase;
  time: number; // seconds running
  distance: number; // logical px
  speed: number;
  playerY: number; // top of player
  vy: number;
  onGround: boolean;
  obstacles: Obstacle[];
  coins: Coin[];
  /** Fact ids collected during this run. */
  runFacts: string[];
  /** Index of the current career level (0-based). */
  levelIndex: number;
  nextSpawnIn: number; // px until next obstacle
  nextCoin: number; // index into the coin schedule
  levelCount: number;
  levelLength: number; // logical px per level
  /** Visible logical width. Objects spawn just past its right edge. */
  viewW: number;
};

export const OBSTACLE_SIZE: Record<ObstacleKind, { w: number; h: number; flying?: boolean }> = {
  monolith: { w: 11 * SPRITE_PX, h: 15 * SPRITE_PX },
  flaky: { w: 10 * SPRITE_PX, h: 10 * SPRITE_PX },
  conflict: { w: 11 * SPRITE_PX, h: 9 * SPRITE_PX },
  debt: { w: 14 * SPRITE_PX, h: 10 * SPRITE_PX },
  creep: { w: 14 * SPRITE_PX, h: 7 * SPRITE_PX },
  pager: { w: 10 * SPRITE_PX, h: 6 * SPRITE_PX, flying: true },
};

/** Clear air between a standing player's head and a flying pager's underside. */
const PAGER_CLEARANCE = 10;

/** Short labels drawn under each obstacle. */
export const OBSTACLE_LABELS: Record<ObstacleKind, string> = {
  monolith: "legacy monolith",
  flaky: "flaky test",
  conflict: "merge conflict",
  debt: "tech debt",
  creep: "scope creep",
  pager: "3 a.m. pager",
};

const GROUND_KINDS: ObstacleKind[] = ["monolith", "flaky", "conflict", "debt", "creep"];

/** Deterministic PRNG so tests and replays are stable. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type EngineOptions = {
  factIds: readonly string[];
  levelCount: number;
  /** Logical px per level. 12 levels × 800 px at 100–175 px/s ≈ 70 s. */
  levelLength?: number;
  seed?: number;
};

export function createGame({ factIds, levelCount, levelLength = 800, seed = 1 }: EngineOptions): GameState & { rng: () => number; factIds: readonly string[] } {
  return {
    phase: "ready",
    time: 0,
    distance: 0,
    speed: START_SPEED,
    playerY: GROUND_Y - PLAYER_H,
    vy: 0,
    onGround: true,
    obstacles: [],
    coins: [],
    runFacts: [],
    levelIndex: 0,
    nextSpawnIn: 260,
    nextCoin: 0,
    levelCount,
    levelLength,
    viewW: WORLD_W,
    rng: mulberry32(seed),
    factIds,
  };
}

export type Engine = ReturnType<typeof createGame>;

export function start(game: Engine) {
  if (game.phase === "ready") game.phase = "running";
}

/** Restart in place, so every reference to this engine (loop, input) sees the fresh run. */
export function resetGame(game: Engine, seed = 1): void {
  const fresh = createGame({
    factIds: game.factIds,
    levelCount: game.levelCount,
    levelLength: game.levelLength,
    seed,
  });
  Object.assign(game, fresh);
  game.phase = "running";
}

export function jump(game: Engine) {
  if (game.phase === "ready") game.phase = "running";
  if (game.phase !== "running") return;
  if (game.onGround) {
    game.vy = JUMP_VELOCITY;
    game.onGround = false;
  }
}

export function pause(game: Engine) {
  if (game.phase === "running") game.phase = "paused";
}

export function resume(game: Engine) {
  if (game.phase === "paused") game.phase = "running";
}

/** Slightly smaller hitboxes than the art, so near misses are fair (as in the dino). */
const PLAYER_INSET = 4;
const OBSTACLE_INSET = 3;

export function playerHitbox(game: Engine): Rect {
  return { x: PLAYER_X + PLAYER_INSET, y: game.playerY + PLAYER_INSET, w: PLAYER_W - 2 * PLAYER_INSET, h: PLAYER_H - PLAYER_INSET };
}

export function obstacleHitbox(o: Obstacle): Rect {
  return { x: o.x + OBSTACLE_INSET, y: o.y + OBSTACLE_INSET, w: Math.max(1, o.w - 2 * OBSTACLE_INSET), h: Math.max(1, o.h - OBSTACLE_INSET) };
}

/** Tell the engine how wide the stage is, so objects enter at the visible right edge. */
export function setViewWidth(game: Engine, viewW: number) {
  game.viewW = Math.max(WORLD_W, Math.round(viewW));
}

export function overlaps(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function pickObstacle(game: Engine): ObstacleKind {
  const level = game.levelIndex;
  const pool: ObstacleKind[] = [...GROUND_KINDS];
  // A pager is passed by staying on the ground, so never put one right after a ground obstacle.
  if (level >= 5 && game.obstacles.every((o) => o.x < game.viewW - 120)) pool.push("pager");
  return pool[Math.floor(game.rng() * pool.length)];
}

function minGapSeconds(level: number): number {
  return Math.max(0.85, 1.6 - level * 0.07);
}

/** Keep obstacles clear of the level flags, so the flag and its label stay readable. */
const FLAG_CLEAR = 60;

function nearFlag(game: Engine, spawnX: number): boolean {
  const world = game.distance - PLAYER_X + spawnX; // where the new obstacle sits along the run
  const n = Math.round(world / game.levelLength);
  return n >= 1 && Math.abs(world - n * game.levelLength) < FLAG_CLEAR;
}

function spawnObstacle(game: Engine) {
  if (nearFlag(game, game.viewW + 10)) {
    game.nextSpawnIn = 20; // try again a little later
    return;
  }
  const kind = pickObstacle(game);
  const size = OBSTACLE_SIZE[kind];
  const flying = OBSTACLE_SIZE[kind].flying;
  game.obstacles.push({
    kind,
    x: game.viewW + 10,
    // A flying pager passes over a standing player: jumping into it is the mistake.
    y: flying ? GROUND_Y - PLAYER_H - PAGER_CLEARANCE - size.h : GROUND_Y - size.h,
    w: size.w,
    h: size.h,
  });
  const gap = minGapSeconds(game.levelIndex) * game.speed;
  game.nextSpawnIn = gap * (1 + game.rng() * 0.6) * (flying ? 1.5 : 1);
}

/**
 * Coins: one fact per coin, spread evenly across the run (a little before each
 * level flag), in arcs above the ground that a normal jump reaches.
 */
function maybeSpawnCoin(game: Engine) {
  const total = game.factIds.length;
  if (game.nextCoin >= total) return;
  const runLength = game.levelCount * game.levelLength;
  const at = ((game.nextCoin + 0.6) / total) * runLength;
  if (game.distance + (game.viewW - PLAYER_X) >= at) {
    const high = game.nextCoin % 2 === 1;
    game.coins.push({
      factId: game.factIds[game.nextCoin],
      x: game.viewW + 10,
      y: GROUND_Y - (high ? 72 : 30),
      size: COIN_SIZE,
      collected: false,
    });
    game.nextCoin += 1;
  }
}

export type StepEvents = {
  hit: boolean;
  collected: string[];
  levelChanged: boolean;
  completed: boolean;
};

/** Advance by one fixed STEP. */
export function step(game: Engine): StepEvents {
  const events: StepEvents = { hit: false, collected: [], levelChanged: false, completed: false };
  if (game.phase !== "running") return events;
  const dt = STEP;
  game.time += dt;
  game.speed = Math.min(MAX_SPEED, START_SPEED + SPEED_ACCEL * game.time);
  const dx = game.speed * dt;
  game.distance += dx;

  // Player physics
  if (!game.onGround) {
    game.vy += GRAVITY * dt;
    game.playerY += game.vy * dt;
    if (game.playerY >= GROUND_Y - PLAYER_H) {
      game.playerY = GROUND_Y - PLAYER_H;
      game.vy = 0;
      game.onGround = true;
    }
  }

  // Levels
  const level = Math.min(game.levelCount - 1, Math.floor(game.distance / game.levelLength));
  if (level !== game.levelIndex) {
    game.levelIndex = level;
    events.levelChanged = true;
  }

  // Spawning
  game.nextSpawnIn -= dx;
  if (game.nextSpawnIn <= 0) spawnObstacle(game);
  maybeSpawnCoin(game);

  // Move world objects
  for (const o of game.obstacles) o.x -= dx;
  for (const c of game.coins) c.x -= dx;
  game.obstacles = game.obstacles.filter((o) => o.x + o.w > -20);
  game.coins = game.coins.filter((c) => !c.collected && c.x + c.size > -20);

  // Coins
  const p: Rect = { x: PLAYER_X, y: game.playerY, w: PLAYER_W, h: PLAYER_H };
  for (const c of game.coins) {
    if (overlaps(p, { x: c.x, y: c.y, w: c.size, h: c.size })) {
      c.collected = true;
      game.runFacts.push(c.factId);
      events.collected.push(c.factId);
    }
  }

  // Obstacles: one life
  const ph = playerHitbox(game);
  for (const o of game.obstacles) {
    if (overlaps(ph, obstacleHitbox(o))) {
      game.phase = "over";
      events.hit = true;
      return events;
    }
  }

  // End of the last level
  if (game.distance >= game.levelCount * game.levelLength) {
    game.phase = "complete";
    events.completed = true;
  }
  return events;
}

/** Distance shown in the HUD, in "metres" (1 logical px ≈ 1 m / 10). */
export function displayDistance(game: Engine): number {
  return Math.floor(game.distance / 10);
}
