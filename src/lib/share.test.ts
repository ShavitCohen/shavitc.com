import { describe, expect, test } from "vitest";
import { SHARE_COPIED, SHARE_URL, SITE_URL, runSharePayload, shareClipboard, shareIntents, winnerSharePayload } from "@/lib/share";

describe("share payloads", () => {
  test("every winner and run share carries the site URL in both the text and the url field", () => {
    const win = winnerSharePayload("00:37");
    expect(win.url).toBe(SHARE_URL);
    expect(win.url.startsWith(SITE_URL)).toBe(true);
    expect(win.url).toContain("ref=game");
    expect(win.text).toContain("I completed the game on Shavit Cohen's site");
    expect(win.text).toContain("in 00:37");
    expect(win.text).toContain("Can you beat my time?");
    expect(win.text).toContain(SHARE_URL);
    expect(shareClipboard(win)).toContain(SHARE_URL);

    const run = runSharePayload(4, 12);
    expect(run.url).toBe(SHARE_URL);
    expect(run.text).toContain("I collected 4 of 12 facts about Shavit Cohen");
    expect(run.text).toContain(SHARE_URL);
  });

  test("share intents include the URL and do not point at a personal LinkedIn profile", () => {
    const payload = winnerSharePayload("01:02");
    const intents = shareIntents(payload);
    expect(intents.map((i) => i.label)).toEqual(["X", "WhatsApp", "LinkedIn"]);
    for (const intent of intents) {
      expect(intent.href).toContain(encodeURIComponent(SHARE_URL));
      expect(intent.href).not.toMatch(/linkedin\.com\/in\//i);
    }
    expect(SHARE_COPIED).toBe("Link copied");
  });
});
