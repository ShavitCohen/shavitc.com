/**
 * Render-side effects for Player 1 Run: particles, hit shake and flash, and the
 * player's squash and stretch. Pure and DOM-free so it can be unit tested.
 * Nothing here touches the simulation.
 */
export type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  ttl: number;
  r: number;
  tone: "acid" | "paper";
};

export type Fx = {
  particles: Particle[];
  /** Wall-clock ms of the last hit and the last landing, 0 for never. */
  hitAt: number;
  landedAt: number;
  wasOnGround: boolean;
};

export const SHAKE_MS = 320;
export const FLASH_MS = 160;
export const SQUASH_MS = 150;
const MAX_PARTICLES = 80;

export function createFx(): Fx {
  return { particles: [], hitAt: 0, landedAt: 0, wasOnGround: true };
}

export function resetFx(fx: Fx) {
  fx.particles = [];
  fx.hitAt = 0;
  fx.landedAt = 0;
  fx.wasOnGround = true;
}

/** A burst of sparks from a picked-up fact. `rng` returns [0, 1). */
export function burst(fx: Fx, x: number, y: number, rng: () => number, count = 18) {
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + rng() * 0.5;
    const sp = 40 + rng() * 90;
    fx.particles.push({
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 25,
      age: 0,
      ttl: 0.45 + rng() * 0.4,
      r: 1 + rng() * 1.8,
      tone: i % 3 === 0 ? "paper" : "acid",
    });
  }
  if (fx.particles.length > MAX_PARTICLES) fx.particles.splice(0, fx.particles.length - MAX_PARTICLES);
}

/** Advance particles by dt seconds. */
export function updateFx(fx: Fx, dt: number) {
  for (const p of fx.particles) {
    p.age += dt;
    p.vy += 260 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  fx.particles = fx.particles.filter((p) => p.age < p.ttl);
}

export function markHit(fx: Fx, now: number) {
  fx.hitAt = now || 1;
}

/** Screen shake offset in logical px at wall-clock `now` (decays to zero). */
export function shakeOffset(fx: Fx, now: number): { x: number; y: number } {
  const age = now - fx.hitAt;
  if (!fx.hitAt || age < 0 || age >= SHAKE_MS) return { x: 0, y: 0 };
  const k = 1 - age / SHAKE_MS;
  const amp = 3.2 * k * k;
  return { x: Math.sin(age * 0.09) * amp, y: Math.cos(age * 0.13) * amp * 0.7 };
}

/** Opacity (0–0.4) of the white-out flash on a hit. */
export function flashAlpha(fx: Fx, now: number): number {
  const age = now - fx.hitAt;
  if (!fx.hitAt || age < 0 || age >= FLASH_MS) return 0;
  return 0.4 * (1 - age / FLASH_MS);
}

/**
 * Squash and stretch for the player, anchored at the feet. Stretches with vertical
 * speed in the air and squashes briefly on landing. Volume is roughly preserved.
 */
export function playerDeform(
  fx: Fx,
  state: { onGround: boolean; vy: number },
  now: number,
  jumpSpeed = 389,
): { sx: number; sy: number } {
  if (!state.onGround) {
    fx.wasOnGround = false;
    const k = Math.min(1, Math.abs(state.vy) / jumpSpeed);
    const sy = 1 + 0.16 * k;
    return { sx: 1 / Math.sqrt(sy), sy };
  }
  if (!fx.wasOnGround) {
    fx.wasOnGround = true;
    fx.landedAt = now || 1;
  }
  const age = now - fx.landedAt;
  if (!fx.landedAt || age < 0 || age >= SQUASH_MS) return { sx: 1, sy: 1 };
  const k = 1 - age / SQUASH_MS;
  const sy = 1 - 0.24 * k * k;
  return { sx: 1 / Math.sqrt(sy), sy };
}
