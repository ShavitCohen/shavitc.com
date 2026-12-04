import { GROUND_Y, PLAYER_H, PLAYER_W, PLAYER_X, WORLD_H, WORLD_W, type Engine } from "@/game/engine";
import { COIN, FLAG, LETTERS, OBSTACLES, PLAYER_JUMP, PLAYER_RUN, SLOT_VARS, type Slot } from "@/game/sprites";

export type Palette = Record<Slot, string>;

export function readPalette(): Palette {
  const css = getComputedStyle(document.documentElement);
  const out = {} as Palette;
  for (const [slot, name] of Object.entries(SLOT_VARS) as [Slot, string][]) {
    out[slot] = css.getPropertyValue(name).trim();
  }
  return out;
}

function drawGrid(ctx: CanvasRenderingContext2D, grid: readonly string[], x: number, y: number, scale: number, pal: Palette) {
  for (let j = 0; j < grid.length; j++) {
    const row = grid[j];
    for (let i = 0; i < row.length; i++) {
      const slot = LETTERS[row[i]];
      if (!slot) continue;
      ctx.fillStyle = pal[slot];
      ctx.fillRect(Math.round(x) + i * scale, Math.round(y) + j * scale, scale, scale);
    }
  }
}

// Deterministic background shapes.
function lcg(seed: number) {
  let x = seed >>> 0;
  return () => {
    x = (x * 1664525 + 1013904223) >>> 0;
    return x / 4294967296;
  };
}

type Tower = { x: number; w: number; h: number };
const SKYLINE_PERIOD = 440;
function makeSkyline(): Tower[] {
  const r = lcg(3);
  const towers: Tower[] = [];
  let x = 0;
  while (x < SKYLINE_PERIOD) {
    const w = 10 + Math.floor(r() * 16);
    const h = 14 + Math.floor(r() * 40);
    towers.push({ x, w, h });
    x += w + 4;
  }
  return towers;
}
const SKYLINE = makeSkyline();

export type RenderOptions = {
  motion: boolean;
  /** Canvas pixels per logical pixel. */
  scale: number;
  /** Visible logical height (canvas height / scale). */
  viewH: number;
  /** Visible logical width (canvas width / scale). */
  viewW: number;
};

export function render(ctx: CanvasRenderingContext2D, game: Engine, pal: Palette, { motion, scale, viewH, viewW }: RenderOptions) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  // Sky fills the whole canvas, including any area above the logical world.
  ctx.fillStyle = pal.sky;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  // Anchor the ground near the bottom: shift the logical world down when the view is taller.
  // Short views (phone landscape): put the ground line at ~82% of the visible height.
  // Tall views: keep the logical world's own ground and extend the ground downward.
  // Desktop: ground line at ~80% of the stage (as in the mockup). Phone landscape: ~72%,
  // leaving room for the ground band and not crowding the footer.
  const groundTarget = viewH * (viewW < 300 ? 0.72 : 0.8);
  const shift = groundTarget - GROUND_Y;
  ctx.setTransform(scale, 0, 0, scale, 0, shift * scale);
  ctx.imageSmoothingEnabled = false;
  const d = motion ? game.distance : 0;

  // Sky
  ctx.fillStyle = pal.sky;
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);

  // Far skyline
  ctx.fillStyle = pal.darker;
  const skyOff = (d * 0.2) % SKYLINE_PERIOD;
  for (let base = -SKYLINE_PERIOD; base < viewW + SKYLINE_PERIOD; base += SKYLINE_PERIOD) {
    for (const t of SKYLINE) {
      const x = Math.round(base + t.x - skyOff);
      ctx.fillRect(x, 118 - t.h, t.w, t.h + 40);
    }
  }

  // Nearer hills (stepped)
  ctx.fillStyle = pal.dark;
  const hillOff = (d * 0.45) % 160;
  ctx.beginPath();
  ctx.moveTo(0, WORLD_H);
  for (let x = -160; x < viewW + 160; x += 20) {
    const k = Math.floor((x + hillOff) / 20);
    const h = 128 + ((k * 7) % 5) * 3;
    ctx.lineTo(x - (hillOff % 20), h);
    ctx.lineTo(x + 20 - (hillOff % 20), h);
  }
  ctx.lineTo(viewW, WORLD_H);
  ctx.closePath();
  ctx.fill();

  // Ground
  ctx.fillStyle = pal.darker;
  ctx.fillRect(0, GROUND_Y + 1, viewW, viewH + 400);
  ctx.fillStyle = pal.acid;
  ctx.fillRect(0, GROUND_Y, viewW, 1.5);
  ctx.fillStyle = pal.dark;
  const gOff = game.distance % 24;
  for (let x = -24; x < viewW + 24; x += 24) {
    ctx.fillRect(Math.round(x - gOff), GROUND_Y + 9, 8, 1);
    ctx.fillRect(Math.round(x + 12 - gOff), GROUND_Y + 18, 5, 1);
  }

  // Level flags at each level boundary
  for (let n = 1; n <= game.levelCount; n++) {
    const fx = PLAYER_X + n * game.levelLength - game.distance;
    if (fx < -20 || fx > viewW + 20) continue;
    drawGrid(ctx, FLAG, fx, GROUND_Y - FLAG.length, 1, pal);
  }

  // Obstacles
  for (const o of game.obstacles) {
    const grid = OBSTACLES[o.kind];
    const s = o.w / Math.max(...grid.map((r) => r.length));
    drawGrid(ctx, grid, o.x, o.y, s, pal);
  }

  // Coins
  for (const c of game.coins) {
    if (c.collected) continue;
    drawGrid(ctx, COIN, c.x, c.y, c.size / 8, pal);
  }

  // Player
  const frame = !game.onGround
    ? PLAYER_JUMP
    : PLAYER_RUN[Math.floor(game.distance / 6) % 2];
  const ps = PLAYER_W / 12;
  drawGrid(ctx, frame, PLAYER_X, game.playerY + (PLAYER_H - 8 * ps), ps, pal);
}
