import { GROUND_Y, OBSTACLE_LABELS, PLAYER_W, PLAYER_X, SPRITE_PX, WORLD_H, WORLD_W, type Engine } from "@/game/engine";
import type { GameLevel } from "@/game/types";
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

/** The pixel font's family as the page set it up (a CSS variable), for canvas text. */
export function readFont(el: HTMLElement): string {
  const family = getComputedStyle(el).getPropertyValue("--font-pixel").trim();
  return family ? `${family}, ui-monospace, monospace` : "ui-monospace, monospace";
}

/**
 * Draws a string-grid sprite. Cell edges are snapped to whole device pixels so
 * the art stays crisp and seamless at any (non-integer) scale.
 */
function drawGrid(ctx: CanvasRenderingContext2D, grid: readonly string[], x: number, y: number, cell: number, pal: Palette) {
  const t = ctx.getTransform();
  const px = (v: number) => Math.round(v * t.a + t.e);
  const py = (v: number) => Math.round(v * t.d + t.f);
  const ox = x;
  const oy = y;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  for (let j = 0; j < grid.length; j++) {
    const row = grid[j];
    const y1 = py(oy + j * cell);
    const h = py(oy + (j + 1) * cell) - y1;
    for (let i = 0; i < row.length; i++) {
      const slot = LETTERS[row[i]];
      if (!slot) continue;
      ctx.fillStyle = pal[slot];
      const x1 = px(ox + i * cell);
      ctx.fillRect(x1, y1, px(ox + (i + 1) * cell) - x1, h);
    }
  }
  ctx.restore();
}


const CUE_MS = 800;

/** Flag cloth is grey until activated, then accent lime. A short wave + "Checkpoint" cue plays on activation. */
function drawFlag(
  ctx: CanvasRenderingContext2D,
  fx: number,
  fy: number,
  cell: number,
  pal: Palette,
  activated: boolean,
  waveAmt: number,
  phase: number,
) {
  const t = ctx.getTransform();
  const px = (v: number) => Math.round(v * t.a + t.e);
  const py = (v: number) => Math.round(v * t.d + t.f);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  for (let j = 0; j < FLAG.length; j++) {
    const row = FLAG[j];
    for (let i = 0; i < row.length; i++) {
      const letter = row[i];
      const slot = LETTERS[letter];
      if (!slot) continue;
      const isCloth = letter === "w" || letter === "o";
      ctx.fillStyle = isCloth ? (activated ? pal.acid : pal.edge) : pal[slot];
      const wave = isCloth && waveAmt > 0 ? Math.sin(phase + j * 0.7 + i * 0.35) * waveAmt * cell : 0;
      const x1 = px(fx + i * cell + wave);
      const y1 = py(fy + j * cell);
      ctx.fillRect(x1, y1, px(fx + (i + 1) * cell + wave) - x1, py(fy + (j + 1) * cell) - y1);
    }
  }
  ctx.restore();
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
  /** Device pixel ratio, so canvas text is a steady CSS size. */
  dpr: number;
  /** Font family for labels (see readFont). */
  font: string;
  /** Career levels, for the "Next · Level" flag labels. */
  levels: readonly GameLevel[];
  /** Wall-clock ms, used for the checkpoint cue. */
  now?: number;
  /** performance.now() when the latest flag was activated, if any. */
  checkpointCueAt?: number;
  /** 1-based flag index that just became a checkpoint. */
  checkpointCueFlag?: number;
};

const pad2 = (n: number) => String(n).padStart(2, "0");

export function render(ctx: CanvasRenderingContext2D, game: Engine, pal: Palette, { motion, scale, viewH, viewW, dpr, font, levels, now = 0, checkpointCueAt = 0, checkpointCueFlag = 0 }: RenderOptions) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  // Sky fills the whole canvas, including any area above the logical world.
  ctx.fillStyle = pal.sky;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  // Anchor the ground near the bottom: shift the logical world down when the view is taller.
  // Short views (phone landscape): put the ground line at ~82% of the visible height.
  // Tall views: keep the logical world's own ground and extend the ground downward.
  // The ground sits at ~80% of the stage, but always leaves room for the full jump arc
  // (about 117 logical px of head room) and a strip of ground below.
  const groundTarget = Math.min(viewH - 22, Math.max(viewH * 0.8, 124));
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

  // Level flags at each level boundary (the pole is the finish line of the level).
  const flags: { x: number; label: string; cue: boolean }[] = [];
  const finished = game.phase === "complete";
  const cueAge = checkpointCueAt ? now - checkpointCueAt : CUE_MS;
  const cueLive = cueAge >= 0 && cueAge < CUE_MS;
  const wavePhase = (now / 140) * (motion ? 1 : 0);
  for (let n = 1; n <= game.levelCount; n++) {
    const fx = PLAYER_X + n * game.levelLength - game.distance;
    if (fx < -SPRITE_PX * 8 || fx > viewW + 260) continue;
    const activated = n <= game.levelIndex || (finished && n <= game.levelCount);
    const cue = cueLive && n === checkpointCueFlag;
    const waveAmt = cue ? 1.2 * (1 - cueAge / CUE_MS) : 0;
    drawFlag(ctx, fx, GROUND_Y - FLAG.length * SPRITE_PX, SPRITE_PX, pal, activated, waveAmt, wavePhase);
    const next = levels[n];
    flags.push({
      x: fx,
      label: cue ? "Checkpoint" : next ? `Next · Level ${pad2(next.level)} · ${next.org}` : "Finish line",
      cue,
    });
  }

  // Obstacles
  const labelled: { x: number; text: string }[] = [];
  for (const o of game.obstacles) {
    const grid = OBSTACLES[o.kind];
    const s = o.w / Math.max(...grid.map((r) => r.length));
    drawGrid(ctx, grid, o.x, o.y, s, pal);
    labelled.push({ x: o.x + o.w / 2, text: OBSTACLE_LABELS[o.kind] });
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
  drawGrid(ctx, frame, PLAYER_X, game.playerY, PLAYER_W / 12, pal);

  // Labels, in screen pixels so the text stays crisp at any scale.
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.textBaseline = "alphabetic";
  const y0 = (GROUND_Y + shift) * scale;
  ctx.font = `${Math.round(12 * dpr)}px ${font}`;
  ctx.textAlign = "center";
  ctx.fillStyle = pal.paper;
  for (const l of labelled) ctx.fillText(l.text.toUpperCase(), l.x * scale, y0 + Math.max(18 * dpr, 5 * scale));
  ctx.font = `${Math.round(13 * dpr)}px ${font}`;
  ctx.textAlign = "right";
  for (const f of flags) {
    // Right-aligned to the pole, so the label arrives from the right just ahead of the flag.
    ctx.fillStyle = pal.acid;
    if (f.cue && checkpointCueAt) {
      ctx.globalAlpha = Math.max(0, 1 - cueAge / CUE_MS);
    }
    ctx.fillText(f.label.toUpperCase(), (f.x + 7 * SPRITE_PX) * scale, y0 - (FLAG.length * SPRITE_PX + 5) * scale);
    ctx.globalAlpha = 1;
  }
}
