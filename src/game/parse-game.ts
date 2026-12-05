import type { GameFact, GameMedia } from "@/game/types";

export class GameContentError extends Error {}

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

function fail(path: string, message: string): never {
  throw new GameContentError(`${path}: ${message}`);
}

function str(v: unknown, path: string): string {
  if (typeof v !== "string" || v.trim() === "") fail(path, "expected a non-empty string");
  return v;
}

function media(v: unknown, path: string): GameMedia | undefined {
  if (v === undefined) return undefined;
  const m = isRecord(v) ? v : fail(path, "expected an object");
  const alt = str(m.alt, `${path}.alt`);
  if (m.type === "image") return { type: "image", src: str(m.src, `${path}.src`), alt };
  if (m.type === "video") {
    return { type: "video", src: str(m.src, `${path}.src`), poster: str(m.poster, `${path}.poster`), alt };
  }
  return fail(`${path}.type`, 'expected "image" or "video"');
}

/** Validates content/game.json. Placeholder facts are allowed in content but gated at render time. */
export function parseGameFacts(value: unknown): GameFact[] {
  const obj = isRecord(value) ? value : fail("game", "expected an object");
  if (!Array.isArray(obj.facts)) fail("game.facts", "expected an array");
  const ids = new Set<string>();
  return obj.facts.map((raw, i) => {
    const path = `game.facts[${i}]`;
    const f = isRecord(raw) ? raw : fail(path, "expected an object");
    const id = str(f.id, `${path}.id`);
    if (ids.has(id)) fail(`${path}.id`, `duplicate id ${id}`);
    ids.add(id);
    if (typeof f.placeholder !== "boolean") fail(`${path}.placeholder`, "expected a boolean");
    const parsed: GameFact = { id, text: str(f.text, `${path}.text`), placeholder: f.placeholder };
    if (f.toast !== undefined) parsed.toast = str(f.toast, `${path}.toast`);
    const m = media(f.media, `${path}.media`);
    if (m) parsed.media = m;
    return parsed;
  });
}

export function hasPlaceholders(facts: readonly GameFact[]): boolean {
  return facts.some((f) => f.placeholder);
}
