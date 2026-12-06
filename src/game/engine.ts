/**
 * Player 1 Run engine: pure game logic (no DOM), stepped at a fixed timestep.
 * Units are "logical pixels"; one sprite pixel is SPRITE_PX logical pixels, and the
 * renderer scales the world up to fit the stage. Level flags are checkpoints.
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
const JUMP_VELOCITY = -389; // apex ≈ 93 px, air time ≈ 0.95 s (button held)
/**
 * Variable jump height: while the button is held the jump rises as before. Letting go
 * (after JUMP_MIN_HOLD seconds) multiplies gravity by RELEASE_GRAVITY until the apex, so
 * the jump height follows how long you hold, from about 80 px (a tap) up to the
 * full ≈ 93 px. Even a tap clears the tallest obstacle (45 px) with room to spare.
 */
export const RELEASE_GRAVITY = 1.25;
export const JUMP_MIN_HOLD = 0.1;
/** Grace after leaving the ground in which a jump still counts, in seconds. */
export const COYOTE_TIME = 0.1;
/** A jump pressed this long before landing still fires on landing, in seconds. */
export const JUMP_BUFFER_TIME = 0.1;

export const START_SPEED = 100; // logical px/s
export const MAX_SPEED = 160;
const SPEED_ACCEL = 0.8; // logical px/s gained per second (a gentler ramp)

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

export type Checkpoint = {
  distance: number;
  time: number;
  speed: number;
  levelIndex: number;
  nextCoin: number;
  factIds: string[];
};

export type GameState = {
  phase: Phase;
  time: number; // seconds running
  distance: number; // logical px
  speed: number;
  playerY: number; // top of player
  vy: number;
  onGround: boolean;
  /** True while the jump button is held (for variable jump height). */
  jumpHeld: boolean;
  /** Seconds since take-off (while airborne). */
  jumpAge: number;
  /** True when the current airtime began with a jump (false if the player walked off a ledge). */
  jumped: boolean;
  /** Seconds left in which a jump still counts after leaving the ground. */
  coyote: number;
  /** Seconds left in which a jump pressed in the air fires on landing. */
  jumpBuffer: number;
  obstacles: Obstacle[];
  coins: Coin[];
  /** Fact ids collected during this run. */
  runFacts: string[];
  /** Index of the current career level (0-based). */
  levelIndex: number;
  nextSpawnIn: number; // px until next obstacle
  nextCoin: number; // index of the next uncollected fact in order
  /** Distance at which the next fact coin may spawn (first appearance or a respawn). */
  coinRespawnAt: number;
  levelCount: number;
  levelLength: number; // logical px per level
  /** Visible logical width. Objects spawn just past its right edge. */
  viewW: number;
  /** Last flag passed in this session, or null before the first flag. */
  checkpoint: Checkpoint | null;
  /** Seconds of obstacle invulnerability remaining (fact-panel resume grace). */
  invuln: number;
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
    jumpHeld: false,
    jumpAge: 0,
    jumped: false,
    coyote: 0,
    jumpBuffer: 0,
    obstacles: [],
    coins: [],
    runFacts: [],
    levelIndex: 0,
    nextSpawnIn: 260,
    nextCoin: 0,
    coinRespawnAt: 0,
    levelCount,
    levelLength,
    viewW: WORLD_W,
    checkpoint: null,
    invuln: 0,
    rng: mulberry32(seed),
    factIds,
  };
}

export type Engine = ReturnType<typeof createGame>;

export function start(game: Engine) {
  if (game.phase === "ready") game.phase = "running";
}

/** World distance at which fact `index` (0-based) is scheduled to spawn. */
export function coinSpawnAt(index: number, factCount: number, levelCount: number, levelLength: number): number {
  return ((index + 0.6) / factCount) * (levelCount * levelLength);
}

/** First coin that still lies ahead of a checkpoint distance. */
export function nextCoinAfter(distance: number, factCount: number, levelCount: number, levelLength: number): number {
  for (let i = 0; i < factCount; i++) {
    if (coinSpawnAt(i, factCount, levelCount, levelLength) > distance) return i;
  }
  return factCount;
}

/** Next fact in order 1–12 that has not been collected on this run. */
export function nextUncollectedIndex(game: Engine): number {
  for (let i = 0; i < game.factIds.length; i++) {
    if (!game.runFacts.includes(game.factIds[i])) return i;
  }
  return game.factIds.length;
}

export function hasAllFacts(game: Engine): boolean {
  return game.factIds.length > 0 && game.factIds.every((id) => game.runFacts.includes(id));
}

/** Gap after a missed (or just collected) coin before the next one may spawn, in logical px. */
export const COIN_RESPAWN_GAP = 360;
const COIN_NEXT_GAP = 200;

export function saveCheckpoint(game: Engine): void {
  const distance = game.levelIndex * game.levelLength;
  game.checkpoint = {
    distance,
    time: game.time,
    speed: game.speed,
    levelIndex: game.levelIndex,
    nextCoin: nextUncollectedIndex(game),
    factIds: [...game.runFacts],
  };
}

/** Restart at the last passed flag. Returns false if no flag has been passed yet. */
export function resumeFromCheckpoint(game: Engine): boolean {
  const cp = game.checkpoint;
  if (!cp) return false;
  game.phase = "running";
  game.time = cp.time;
  game.distance = cp.distance;
  game.speed = cp.speed;
  game.levelIndex = cp.levelIndex;
  game.runFacts = [...cp.factIds];
  game.nextCoin = nextUncollectedIndex(game);
  game.coinRespawnAt = cp.distance + COIN_NEXT_GAP;
  game.obstacles = [];
  game.coins = [];
  game.nextSpawnIn = 260;
  game.playerY = GROUND_Y - PLAYER_H;
  game.vy = 0;
  game.onGround = true;
  game.jumpHeld = false;
  game.jumpAge = 0;
  game.jumped = false;
  game.coyote = 0;
  game.jumpBuffer = 0;
  game.invuln = 0;
  return true;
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

function takeOff(game: Engine) {
  game.vy = JUMP_VELOCITY;
  game.onGround = false;
  game.jumped = true;
  game.jumpAge = 0;
  game.coyote = 0;
  game.jumpBuffer = 0;
}

/**
 * Jump button pressed. Takes off at once on the ground (or within the coyote window);
 * in the air it is remembered for JUMP_BUFFER_TIME and fires on landing.
 * Returns true when this call took off.
 */
export function jump(game: Engine): boolean {
  if (game.phase === "ready") game.phase = "running";
  if (game.phase !== "running") return false;
  game.jumpHeld = true;
  if (game.onGround || game.coyote > 0) {
    takeOff(game);
    return true;
  }
  game.jumpBuffer = JUMP_BUFFER_TIME;
  return false;
}

/** Jump button released: an early release shortens the jump. */
export function releaseJump(game: Engine) {
  game.jumpHeld = false;
}

/** The player leaves the ground without jumping (a ledge). The coyote window starts. */
export function walkOff(game: Engine) {
  if (!game.onGround) return;
  game.onGround = false;
  game.jumped = false;
  game.jumpAge = 0;
  game.coyote = COYOTE_TIME;
}

export function pause(game: Engine) {
  if (game.phase === "running") game.phase = "paused";
}

export function resume(game: Engine) {
  if (game.phase === "paused") game.phase = "running";
}

/** Grant (or extend) obstacle invulnerability, in seconds. */
export function grantInvuln(game: Engine, seconds: number) {
  if (seconds <= 0) return;
  game.invuln = Math.max(game.invuln, seconds);
}

/** Slightly smaller hitboxes than the art, so near misses are fair (as in the dino). */
const PLAYER_INSET = 6;
const OBSTACLE_INSET = 4;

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

function minGapSeconds(level: number, looping = false): number {
  const base = Math.max(0.85, 1.6 - level * 0.07);
  // Once the last level stretches on for missing facts, keep gaps wide enough
  // that a jump still lands before the next obstacle at MAX_SPEED.
  return looping ? Math.max(base, 1.25) : base;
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
  const looping = game.distance >= game.levelCount * game.levelLength;
  const gap = minGapSeconds(game.levelIndex, looping) * game.speed;
  game.nextSpawnIn = gap * (1 + game.rng() * 0.6) * (flying ? 1.5 : 1);
}

/**
 * Coins: the next uncollected fact in order 1–12. Its first appearance is a
 * little before the matching level flag; if it is missed it comes back after
 * a short gap, and keeps coming back until it is collected.
 */
function maybeSpawnCoin(game: Engine) {
  if (game.coins.some((c) => !c.collected)) return;
  const i = nextUncollectedIndex(game);
  if (i >= game.factIds.length) return;
  game.nextCoin = i;
  const scheduled = coinSpawnAt(i, game.factIds.length, game.levelCount, game.levelLength);
  const at = Math.max(scheduled, game.coinRespawnAt);
  if (game.distance + (game.viewW - PLAYER_X) >= at) {
    // First appearances alternate height; a missed fact that comes back
    // (or any coin after the finish line) stays low so the loop stays fair.
    const isRespawn = game.distance + (game.viewW - PLAYER_X) > scheduled + 1;
    // First fact is high so a standing first life usually ends before a pickup (e2e and fairness).
    const high = !isRespawn && i % 2 === 0;
    game.coins.push({
      factId: game.factIds[i],
      x: game.viewW + 10,
      y: GROUND_Y - (high ? 72 : 30),
      size: COIN_SIZE,
      collected: false,
    });
  }
}

export type StepEvents = {
  hit: boolean;
  collected: string[];
  /** Where each fact was picked up (logical px, centre of the dot), for effects. */
  collectedAt: { id: string; x: number; y: number }[];
  /** A buffered jump fired on landing. */
  jumped: boolean;
  levelChanged: boolean;
  completed: boolean;
};

/** Advance by one fixed STEP. */
export function step(game: Engine): StepEvents {
  const events: StepEvents = { hit: false, collected: [], collectedAt: [], jumped: false, levelChanged: false, completed: false };
  if (game.phase !== "running") return events;
  const dt = STEP;
  game.time += dt;
  if (game.invuln > 0) game.invuln = Math.max(0, game.invuln - dt);
  // Speed is capped so a long loop of the last level cannot run away.
  game.speed = Math.min(MAX_SPEED, START_SPEED + SPEED_ACCEL * game.time);
  const dx = game.speed * dt;
  game.distance += dx;

  // Player physics
  game.jumpBuffer = Math.max(0, game.jumpBuffer - dt);
  if (!game.onGround) {
    game.jumpAge += dt;
    if (!game.jumped) game.coyote = Math.max(0, game.coyote - dt);
    // Variable height: after an early release, gravity is stronger on the way up.
    const cut = game.jumped && !game.jumpHeld && game.jumpAge >= JUMP_MIN_HOLD && game.vy < 0;
    game.vy += GRAVITY * (cut ? RELEASE_GRAVITY : 1) * dt;
    game.playerY += game.vy * dt;
    if (game.playerY >= GROUND_Y - PLAYER_H) {
      game.playerY = GROUND_Y - PLAYER_H;
      game.vy = 0;
      game.onGround = true;
      game.coyote = 0;
      if (game.jumpBuffer > 0) {
        takeOff(game);
        events.jumped = true;
      }
    }
  }

  // Levels
  const level = Math.min(game.levelCount - 1, Math.floor(game.distance / game.levelLength));
  if (level !== game.levelIndex) {
    game.levelIndex = level;
    events.levelChanged = true;
    saveCheckpoint(game);
  }

  // Spawning
  game.nextSpawnIn -= dx;
  if (game.nextSpawnIn <= 0) spawnObstacle(game);
  maybeSpawnCoin(game);

  // Move world objects
  for (const o of game.obstacles) o.x -= dx;
  for (const c of game.coins) c.x -= dx;
  game.obstacles = game.obstacles.filter((o) => o.x + o.w > -20);

  // Coins: collect first, then drop missed ones so they can respawn a bit later.
  const p: Rect = { x: PLAYER_X, y: game.playerY, w: PLAYER_W, h: PLAYER_H };
  for (const c of game.coins) {
    if (c.collected) continue;
    if (overlaps(p, { x: c.x, y: c.y, w: c.size, h: c.size })) {
      c.collected = true;
      game.runFacts.push(c.factId);
      events.collected.push(c.factId);
      events.collectedAt.push({ id: c.factId, x: c.x + c.size / 2, y: c.y + c.size / 2 });
      game.coinRespawnAt = game.distance + COIN_NEXT_GAP;
    }
  }
  if (hasAllFacts(game)) {
    game.phase = "complete";
    events.completed = true;
    return events;
  }
  const kept: Coin[] = [];
  for (const c of game.coins) {
    if (c.collected) continue;
    if (c.x + c.size <= -20) {
      game.coinRespawnAt = game.distance + COIN_RESPAWN_GAP;
      continue;
    }
    kept.push(c);
  }
  game.coins = kept;

  // Obstacles: a hit ends the attempt (Resume from the last flag, if any).
  // Skip while invulnerable, so a fact-panel resume cannot cause an instant crash.
  if (game.invuln <= 0) {
    const ph = playerHitbox(game);
    for (const o of game.obstacles) {
      if (overlaps(ph, obstacleHitbox(o))) {
        game.phase = "over";
        events.hit = true;
        return events;
      }
    }
  }

  // The last level (Tikal / Now) keeps running until all 12 facts are collected.
  return events;
}

/** Distance shown in the HUD, in "metres" (1 logical px ≈ 1 m / 10). */
export function displayDistance(game: Engine): number {
  return Math.floor(game.distance / 10);
}
