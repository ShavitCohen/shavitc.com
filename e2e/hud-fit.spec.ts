import { expect, test } from "@playwright/test";

// The HUD is a single 48px row with the WhatsApp icon among five socials. It must not wrap or
// overflow at tablet and phone-landscape widths (it did at 844x390).
test.describe("HUD fits one row", () => {
  test.skip(({ isMobile }) => isMobile, "viewport sizes are set explicitly");
  for (const [width, height] of [
    [761, 390],
    [800, 400],
    [844, 390],
    [900, 500],
    [1024, 600],
    [1280, 720],
    [1440, 900],
  ]) {
    test(`at ${width}x${height}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.goto("/");
      await page.getByRole("heading", { level: 1 }).waitFor();
      const result = await page.evaluate(() => {
        const hud = document.querySelector(".hud")!;
        const box = hud.getBoundingClientRect();
        const outside = [...hud.querySelectorAll("a, button")]
          .filter((el) => {
            const r = el.getBoundingClientRect();
            return r.width > 0 && (r.bottom > box.bottom + 1 || r.top < box.top - 1);
          })
          .map((el) => el.textContent?.trim() || el.getAttribute("aria-label") || el.tagName);
        return { height: box.height, outside, overflow: hud.scrollWidth - hud.clientWidth };
      });
      expect(result.height).toBe(48);
      expect(result.outside).toEqual([]);
      expect(result.overflow).toBeLessThanOrEqual(0);
    });
  }
});
