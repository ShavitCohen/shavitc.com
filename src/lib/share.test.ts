import { describe, expect, test } from "vitest";
import { SHARE_COPIED, SHARE_URL, SITE_URL, endScreenSharePayload, runSharePayload, shareClipboard, shareIntents, winnerSharePayload } from "@/lib/share";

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

  test("the end-screen WhatsApp share uses the completed line only after 12/12", () => {
    const won = endScreenSharePayload({ completed: true, collected: 12, total: 12, timeLabel: "00:41" });
    expect(won.text).toContain("I completed the game on Shavit Cohen's site");
    expect(won.text).toContain("in 00:41");
    const wa = shareIntents(won).find((i) => i.label === "WhatsApp");
    expect(wa?.href).toContain(encodeURIComponent("I completed the game on Shavit Cohen's site"));

    const over = endScreenSharePayload({ completed: false, collected: 3, total: 12, timeLabel: "00:41" });
    expect(over.text).toContain("I collected 3 of 12 facts about Shavit Cohen");
    expect(over.text).not.toContain("I completed the game");
    const overWa = shareIntents(over).find((i) => i.label === "WhatsApp");
    expect(overWa?.href).not.toContain(encodeURIComponent("I completed the game"));
  });
});
