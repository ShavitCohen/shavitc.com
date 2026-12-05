import { expect, test } from "@playwright/test";

// The levels and merge-line stages are held by CSS position: sticky (compositor-driven), not by a
// JavaScript pin that switches to position: fixed. Scrolling through them must not shift layout.

test.describe("scroll smoothness (desktop, motion on)", () => {
  test.skip(({ isMobile }) => isMobile, "wheel scrolling is a desktop path");

  test("pinned stages are sticky, sections keep their height, and scrolling shifts nothing", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.addInitScript(() => {
      (window as unknown as { __cls: number }).__cls = 0;
      new PerformanceObserver((list) => {
        for (const e of list.getEntries() as unknown as Array<{ value: number; hadRecentInput: boolean }>) {
          if (!e.hadRecentInput) (window as unknown as { __cls: number }).__cls += e.value;
        }
      }).observe({ type: "layout-shift", buffered: true });
    });
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-scenes", "on");

    for (const stage of [".levels__stage", ".mergeline__stage"]) {
      await expect(page.locator(stage)).toHaveCSS("position", "sticky");
    }
    await expect(page.locator(".pin-spacer")).toHaveCount(0);

    // Each pinned section is one screen plus its horizontal travel tall, and the stage fits in it.
    for (const [section, stage] of [
      [".levels", ".levels__stage"],
      [".mergeline__pin", ".mergeline__stage"],
    ] as const) {
      const sizes = await page.evaluate(
        ([a, b]) => ({
          section: document.querySelector(a)!.getBoundingClientRect().height,
          stage: document.querySelector(b)!.getBoundingClientRect().height,
          view: innerHeight,
        }),
        [section, stage],
      );
      expect(sizes.stage).toBeCloseTo(sizes.view, 0);
      expect(sizes.section).toBeGreaterThan(sizes.view * 2);
    }

    // Scroll the whole page with a real wheel and check the stage holds still while it is pinned.
    await page.mouse.move(720, 450);
    const total = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    let heldFrames = 0;
    for (let y = 0; y < total + 400; y += 160) {
      await page.mouse.wheel(0, 160);
      await page.waitForTimeout(16);
      const tops = await page.evaluate(() =>
        [".levels__stage", ".mergeline__stage"].map((s) => Math.round(document.querySelector(s)!.getBoundingClientRect().top)),
      );
      if (tops.some((t) => t === 0)) heldFrames++;
    }
    await page.waitForTimeout(600);
    expect(heldFrames, "a stage should sit at the top of the screen while pinned").toBeGreaterThan(10);
    const cls = await page.evaluate(() => (window as unknown as { __cls: number }).__cls);
    expect(cls, "scrolling through the pinned sections must not shift layout").toBeLessThan(0.05);
  });

  test("the HUD level label and ghost year do not resize their boxes when the level changes", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-scenes", "on");
    const levels = page.locator("section.levels");
    const top = await levels.evaluate((el) => el.getBoundingClientRect().top + scrollY);
    await page.evaluate((y) => window.scrollTo(0, y + 10), top);
    await page.waitForTimeout(500);
    const rect = () =>
      page.evaluate(() => {
        const r = (s: string) => {
          const b = document.querySelector(s)!.getBoundingClientRect();
          return [b.x, b.y, b.width, b.height].map((n) => Math.round(n));
        };
        return { hud: r(".hud__right"), year: r(".levels__year") };
      });
    const first = await rect();
    const span = await levels.evaluate((el) => el.getBoundingClientRect().height);
    await page.evaluate((y) => window.scrollTo(0, y), top + span * 0.5);
    await page.waitForTimeout(700);
    expect(await rect()).toEqual(first);
  });
});
