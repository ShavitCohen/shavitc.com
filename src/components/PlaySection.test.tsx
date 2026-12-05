import { afterEach, describe, expect, test, vi } from "vitest";
import { PlaySection } from "@/components/PlaySection";

afterEach(() => vi.unstubAllEnvs());

describe("PlaySection gating", () => {
  test("renders nothing on a production build while facts are placeholders", () => {
    vi.stubEnv("VERCEL_ENV", "production");
    expect(PlaySection()).toBeNull();
  });

  test("renders the launcher, preview-only, on a preview build with the switch off", () => {
    vi.stubEnv("VERCEL_ENV", "preview");
    const el = PlaySection();
    expect(el).not.toBeNull();
    expect(el?.props.previewOnly).toBe(true);
  });

  test("renders on a local or CI build (no VERCEL_ENV), still preview-only", () => {
    vi.stubEnv("VERCEL_ENV", "");
    const el = PlaySection();
    expect(el?.props.previewOnly).toBe(true);
  });
});
