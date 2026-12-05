import { afterEach, describe, expect, test, vi } from "vitest";
import { PlaySection } from "@/components/PlaySection";

afterEach(() => vi.unstubAllEnvs());

describe("PlaySection gating", () => {
  test("renders the launcher on a production build when the switch is on", () => {
    vi.stubEnv("VERCEL_ENV", "production");
    const el = PlaySection();
    expect(el).not.toBeNull();
    expect(el?.props.previewOnly).toBe(false);
  });

  test("renders the launcher on a preview build, not preview-only, when the switch is on", () => {
    vi.stubEnv("VERCEL_ENV", "preview");
    const el = PlaySection();
    expect(el).not.toBeNull();
    expect(el?.props.previewOnly).toBe(false);
  });

  test("renders on a local or CI build (no VERCEL_ENV), not preview-only, when the switch is on", () => {
    vi.stubEnv("VERCEL_ENV", "");
    const el = PlaySection();
    expect(el?.props.previewOnly).toBe(false);
  });
});
