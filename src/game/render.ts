import { GROUND_Y, OBSTACLE_LABELS, PLAYER_H, PLAYER_W, PLAYER_X, SPRITE_PX, WORLD_H, type Engine } from "@/game/engine";
import type { GameLevel } from "@/game/types";
import { checkpointFlagLabel, checkpointPlateSize, fitCheckpointPlate, LABEL_INSET_CSS, PLATE_MIN_WIDTH_CSS } from "@/game/flag-label";
import { getGameLogoPlate } from "@/game/logo-cache";
import { COIN_ART, OBSTACLE_ART, SLOT_VARS, type Slot, type VectorSprite } from "@/game/sprites";
import { flashAlpha, playerDeform, shakeOffset, type Fx } from "@/game/fx";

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

const pathCache = new Map<string, Path2D>();
function path2d(d: string): Path2D {
  let p = pathCache.get(d);
  if (!p) {
    p = new Path2D(d);
    pathCache.set(d, p);
  }
  return p;
}

/** Draws a vector sprite with its top-left at (x, y), in logical units. */
function drawSprite(ctx: CanvasRenderingContext2D, sprite: VectorSprite, x: number, y: number, pal: Palette) {
  ctx.save();
  ctx.translate(x, y);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const part of sprite.parts) {
    const p = path2d(part.d);
    if (part.fill) {
      ctx.fillStyle = pal[part.fill];
      ctx.fill(p);
    }
    if (part.stroke) {
      ctx.strokeStyle = pal[part.stroke];
      ctx.lineWidth = part.sw ?? 1.5;
      ctx.stroke(p);
    }
  }
  ctx.restore();
}

function roundRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Radians of stride per logical px run. */
const STRIDE = 0.13;

/**
 * Player 1, drawn from vector shapes in a 36 × 24 box: a smooth two-bone run cycle,
 * arms that swing against the legs, a tucked jump pose and a trailing scarf.
 * Squash and stretch are applied around the feet.
 */
function drawPlayer(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  game: Engine,
  pal: Palette,
  motion: boolean,
  now: number,
  sx: number,
  sy: number,
) {
  const air = !game.onGround;
  const phase = motion ? game.distance * STRIDE : 0;
  ctx.save();
  ctx.translate(x + PLAYER_W / 2, y + PLAYER_H);
  ctx.scale(sx, sy);
  ctx.translate(-PLAYER_W / 2, -PLAYER_H);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const bob = air || !motion ? 0 : -Math.abs(Math.sin(phase)) * 1;

  // Scarf, trailing behind.
  const flutter = motion ? Math.sin(now / 90) * 1.2 : 0;
  const lift = air ? -Math.max(-3, Math.min(3, game.vy / 90)) : 0;
  ctx.strokeStyle = pal.acid;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(11, 10.6 + bob);
  ctx.bezierCurveTo(6, 10.5 + flutter + bob, 3, 12 + lift + bob, -2, 11 + lift * 1.6 + flutter + bob);
  ctx.stroke();

  // Legs: hip → knee → foot.
  ctx.strokeStyle = pal.paper;
  ctx.lineWidth = 2.7;
  for (let i = 0; i < 2; i++) {
    const hx = 15 + i * 6;
    const hy = 17 + bob;
    let kx: number;
    let ky: number;
    let fx: number;
    let fy: number;
    if (air) {
      // Tucked: front knee up, back leg trailing.
      const front = i === 1;
      kx = hx + (front ? 3 : -2.4);
      ky = hy + (front ? 2.6 : 3.2);
      fx = kx + (front ? 0.2 : -3);
      fy = ky + (front ? 3.6 : 2.4);
    } else {
      const a = Math.sin(phase + i * Math.PI);
      const thigh = a * 0.85;
      kx = hx + Math.sin(thigh) * 3.8;
      ky = hy + Math.cos(thigh) * 3.8;
      const bend = 0.95 * (0.5 - 0.5 * Math.cos(phase + i * Math.PI + 1.1));
      const shin = thigh - bend;
      fx = kx + Math.sin(shin) * 3.6;
      fy = Math.min(PLAYER_H - 0.4, ky + Math.cos(shin) * 3.6);
    }
    ctx.beginPath();
    ctx.moveTo(hx, hy);
    ctx.lineTo(kx, ky);
    ctx.lineTo(fx, fy);
    ctx.stroke();
  }

  // Arms: swing against the legs, or reach up in the air.
  ctx.lineWidth = 2.3;
  for (let i = 0; i < 2; i++) {
    const shx = 10 + i * 16;
    const shy = 12.6 + bob;
    let hx: number;
    let hy: number;
    if (air) {
      hx = shx + (i ? 4.4 : -3.6);
      hy = shy - 4.6;
    } else {
      const a = Math.sin(phase + (1 - i) * Math.PI) * 0.9;
      hx = shx + Math.sin(a) * 6 + (i ? 1.2 : -0.6);
      hy = shy + Math.cos(a) * 5.6;
    }
    ctx.beginPath();
    ctx.moveTo(shx, shy);
    ctx.lineTo(hx, hy);
    ctx.stroke();
  }

  // Torso.
  ctx.fillStyle = pal.acid;
  roundRectPath(ctx, 9, 9.8 + bob, 18, 8.4, 3.2);
  ctx.fill();
  // Head and visor.
  ctx.fillStyle = pal.paper;
  roundRectPath(ctx, 10, 0.4 + bob, 16, 10, 4.6);
  ctx.fill();
  ctx.fillStyle = pal.sky;
  roundRectPath(ctx, 14, 2.9 + bob, 11, 4.4, 2.2);
  ctx.fill();
  ctx.strokeStyle = pal.acid;
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.moveTo(18.4, 5.1 + bob);
  ctx.lineTo(18.4, 5.1 + bob);
  ctx.moveTo(22.2, 5.1 + bob);
  ctx.lineTo(22.2, 5.1 + bob);
  ctx.stroke();
  ctx.restore();
}

/** A level flag: pole, a pennant that ripples, and a lime cloth once it is a checkpoint. */
function drawFlag(
  ctx: CanvasRenderingContext2D,
  fx: number,
  pal: Palette,
  activated: boolean,
  waveAmt: number,
  phase: number,
) {
  const top = GROUND_Y - FLAG_H;
  const px = fx + 1.5;
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = pal.paper;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(px, top);
  ctx.lineTo(px, GROUND_Y);
  ctx.stroke();
  const x0 = px + 1.2;
  const len = 19;
  const wave = (t: number) => Math.sin(phase + t * 4.2) * (0.5 + waveAmt * 2.4) * t;
  ctx.fillStyle = activated ? pal.acid : pal.edge;
  ctx.beginPath();
  ctx.moveTo(x0, top + 0.5);
  for (let i = 1; i <= 8; i++) {
    const t = i / 8;
    ctx.lineTo(x0 + t * len, top + 0.5 + t * 4.5 + wave(t));
  }
  for (let i = 8; i >= 0; i--) {
    const t = i / 8;
    ctx.lineTo(x0 + t * len * 0.78, top + 12 - t * 1 + wave(t * 0.78));
  }
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = pal.paper;
  ctx.beginPath();
  ctx.arc(px, top - 0.6, 2.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

const CUE_MS = 800;
/** Flag pole height (logical px). */
const FLAG_H = 13 * SPRITE_PX;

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
  /** Effects state (particles, hit shake and flash, squash). */
  fx: Fx;
  /** Wall-clock ms, used for the checkpoint cue and effects. */
  now?: number;
  /** performance.now() when the latest flag was activated, if any. */
  checkpointCueAt?: number;
  /** 1-based flag index that just became a checkpoint. */
  checkpointCueFlag?: number;
};


export function render(ctx: CanvasRenderingContext2D, game: Engine, pal: Palette, { motion, scale, viewH, viewW, dpr, font, levels, fx, now = 0, checkpointCueAt = 0, checkpointCueFlag = 0 }: RenderOptions) {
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
  const shake = motion ? shakeOffset(fx, now) : { x: 0, y: 0 };
  ctx.setTransform(scale, 0, 0, scale, shake.x * scale, (shift + shake.y) * scale);
  // Vector art: smoothing stays on, edges are anti-aliased at the device resolution.
  ctx.imageSmoothingEnabled = true;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const d = motion ? game.distance : 0;

  // Sky (also covers the shake margin)
  ctx.fillStyle = pal.sky;
  ctx.fillRect(-8, -8 - shift, viewW + 16, viewH + 16);

  // Far skyline
  ctx.fillStyle = pal.darker;
  const skyOff = (d * 0.2) % SKYLINE_PERIOD;
  for (let base = -SKYLINE_PERIOD; base < viewW + SKYLINE_PERIOD; base += SKYLINE_PERIOD) {
    for (const t of SKYLINE) {
      const x = base + t.x - skyOff;
      if (x > viewW + 20 || x + t.w < -20) continue;
      roundRectPath(ctx, x, 118 - t.h, t.w, t.h + 40, 1.5);
      ctx.fill();
    }
  }

  // Nearer hills: a smooth rolling ridge in world coordinates.
  ctx.fillStyle = pal.dark;
  const hillShift = d * 0.45;
  ctx.beginPath();
  ctx.moveTo(-8, WORLD_H + 400);
  for (let x = -8; x <= viewW + 8; x += 6) {
    const w = x + hillShift;
    ctx.lineTo(x, 130 + Math.sin(w * 0.035) * 6 + Math.sin(w * 0.011 + 1.3) * 7);
  }
  ctx.lineTo(viewW + 8, WORLD_H + 400);
  ctx.closePath();
  ctx.fill();

  // Ground
  ctx.fillStyle = pal.darker;
  ctx.fillRect(-8, GROUND_Y + 0.75, viewW + 16, viewH + 400);
  ctx.strokeStyle = pal.acid;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-8, GROUND_Y + 0.4);
  ctx.lineTo(viewW + 8, GROUND_Y + 0.4);
  ctx.stroke();
  ctx.strokeStyle = pal.dark;
  ctx.lineWidth = 1.3;
  const gOff = (motion ? game.distance : 0) % 24;
  ctx.beginPath();
  for (let x = -24; x < viewW + 24; x += 24) {
    ctx.moveTo(x - gOff, GROUND_Y + 9);
    ctx.lineTo(x - gOff + 8, GROUND_Y + 9);
    ctx.moveTo(x + 12 - gOff, GROUND_Y + 18);
    ctx.lineTo(x + 17 - gOff, GROUND_Y + 18);
  }
  ctx.stroke();

  // Level flags at each level boundary (the pole is the finish line of the level).
  const flags: { x: number; cue: boolean; text: string; logoId: string | null; nameUnderLogo: string | null }[] = [];
  const finished = game.phase === "complete";
  const cueAge = checkpointCueAt ? now - checkpointCueAt : CUE_MS;
  const cueLive = cueAge >= 0 && cueAge < CUE_MS;
  const wavePhase = (now / 140) * (motion ? 1 : 0);
  for (let n = 1; n <= game.levelCount; n++) {
    const fx0 = PLAYER_X + n * game.levelLength - game.distance;
    if (fx0 < -SPRITE_PX * 8 || fx0 > viewW + 420) continue;
    const activated = n <= game.levelIndex || (finished && n <= game.levelCount);
    const cue = cueLive && n === checkpointCueFlag;
    const waveAmt = cue ? 1.2 * (1 - cueAge / CUE_MS) : 0;
    drawFlag(ctx, fx0, pal, activated, waveAmt, wavePhase);
    const cap = checkpointFlagLabel({
      cue,
      next: levels[n],
      previous: levels[n - 1],
      logoReady: (id) => getGameLogoPlate(id) !== null,
    });
    flags.push({ x: fx0, cue, text: cap.text, logoId: cap.logoId, nameUnderLogo: cap.nameUnderLogo });
  }

  // Obstacles
  const labelled: { x: number; text: string }[] = [];
  for (const o of game.obstacles) {
    const art: VectorSprite = OBSTACLE_ART[o.kind];
    // A pager hovers: a gentle bob that stays well inside its clearance.
    const bob = o.kind === "pager" && motion ? Math.sin(now / 260 + o.x * 0.04) * 1.2 : 0;
    drawSprite(ctx, art, o.x, o.y + bob, pal);
    labelled.push({ x: o.x + o.w / 2, text: OBSTACLE_LABELS[o.kind] });
  }

  // Coins: a lime fact dot with a slow pulse ring.
  for (const c of game.coins) {
    if (c.collected) continue;
    const bob = motion ? Math.sin(now / 320 + c.x * 0.05) * 1.4 : 0;
    if (motion) {
      const t = (now / 1100) % 1;
      ctx.globalAlpha = 0.4 * (1 - t);
      ctx.strokeStyle = pal.acid;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(c.x + c.size / 2, c.y + c.size / 2 + bob, c.size / 2 + 1 + t * 7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    drawSprite(ctx, COIN_ART, c.x, c.y + bob, pal);
  }

  // Player
  const deform = motion ? playerDeform(fx, game, now) : { sx: 1, sy: 1 };
  drawPlayer(ctx, PLAYER_X, game.playerY, game, pal, motion, now, deform.sx, deform.sy);

  // Particles
  if (motion) {
    for (const p of fx.particles) {
      const k = 1 - p.age / p.ttl;
      ctx.globalAlpha = Math.max(0, k);
      ctx.fillStyle = p.tone === "acid" ? pal.acid : pal.paper;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * (0.4 + 0.6 * k), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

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
  ctx.textBaseline = "middle";
  const flagTop = y0 - FLAG_H * scale;
  const plateGap = Math.max(Math.round(5 * dpr), Math.round(2 * scale));
  for (const f of flags) {
    // Right-aligned to the pole, so the label arrives from the right just ahead of the flag.
    if (f.cue && checkpointCueAt) {
      ctx.globalAlpha = Math.max(0, 1 - cueAge / CUE_MS);
    }
    const right = (f.x + 7 * SPRITE_PX) * scale;
    const plate = f.logoId ? getGameLogoPlate(f.logoId) : null;
    if (plate) {
      const { height: lh, maxWidth } = checkpointPlateSize(scale, dpr, FLAG_H);
      const aspect = plate.width / Math.max(1, plate.height);
      let lw = Math.round(lh * aspect);
      let ph = lh;
      if (lw > maxWidth) {
        lw = maxWidth;
        ph = Math.max(1, Math.round(maxWidth / aspect));
      }
      const padX = Math.round(4 * dpr);
      const padY = Math.round(3 * dpr);
      const gap = Math.round(6 * dpr);
      const inset = Math.round(LABEL_INSET_CSS * dpr);
      const label = f.text.toUpperCase();
      const fitted = fitCheckpointPlate({
        boxW: lw + padX * 2,
        minBoxW: Math.round(PLATE_MIN_WIDTH_CSS * dpr),
        right,
        labelW: ctx.measureText(label).width,
        gap,
        inset,
      });
      if (fitted.boxW < lw + padX * 2) {
        lw = Math.max(1, fitted.boxW - padX * 2);
        ph = Math.max(1, Math.round(lw / aspect));
      }
      const boxW = fitted.boxW;
      const boxH = ph + padY * 2;
      const captionH = f.nameUnderLogo ? Math.round(12 * dpr) + Math.round(2 * dpr) : 0;
      const boxX = right - boxW;
      const boxY = flagTop - plateGap - captionH - boxH;
      ctx.fillStyle = pal.darker;
      ctx.strokeStyle = pal.paper;
      ctx.lineWidth = Math.max(1, Math.round(dpr));
      roundRectPath(ctx, boxX, boxY, boxW, boxH, Math.round(2 * dpr));
      ctx.fill();
      ctx.stroke();
      ctx.save();
      // Logos are type, not sprites: smooth them even though the canvas is pixelated.
      ctx.imageSmoothingEnabled = true;
      if ("imageSmoothingQuality" in ctx) ctx.imageSmoothingQuality = "high";
      ctx.drawImage(plate, boxX + padX, boxY + padY, lw, ph);
      ctx.restore();
      ctx.fillStyle = pal.acid;
      ctx.fillText(label, fitted.textX, boxY + boxH / 2);
      if (f.nameUnderLogo) {
        ctx.font = `${Math.round(11 * dpr)}px ${font}`;
        ctx.textAlign = "center";
        ctx.fillText(f.nameUnderLogo.toUpperCase(), boxX + boxW / 2, boxY + boxH + Math.round(8 * dpr));
        ctx.font = `${Math.round(13 * dpr)}px ${font}`;
        ctx.textAlign = "right";
      }
    } else {
      ctx.fillStyle = pal.acid;
      ctx.fillText(f.text.toUpperCase(), right, flagTop - plateGap);
    }
    ctx.globalAlpha = 1;
  }
  ctx.textBaseline = "alphabetic";
  // Hit flash: a brief white-out over the whole canvas (motion only).
  const flash = motion ? flashAlpha(fx, now) : 0;
  if (flash > 0) {
    ctx.globalAlpha = flash;
    ctx.fillStyle = pal.paper;
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.globalAlpha = 1;
  }
}
