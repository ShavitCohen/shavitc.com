import { describe, expect, test } from "vitest";
import { whatsapp } from "@/content";
import { endScreenWhatsAppHref } from "@/game/whatsapp-prefill";

describe("endScreenWhatsAppHref", () => {
  test("uses the completed prefill only after a genuine 12/12 run", () => {
    expect(
      endScreenWhatsAppHref({
        completed: true,
        siteHref: whatsapp.siteHref,
        winnerHref: whatsapp.winnerHref,
      }),
    ).toBe(whatsapp.winnerHref);
    expect(whatsapp.winnerHref).toContain(encodeURIComponent("I completed the game on your website"));
  });

  test("keeps the site prefill for a crash, quit, or partial run", () => {
    expect(
      endScreenWhatsAppHref({
        completed: false,
        siteHref: whatsapp.siteHref,
        winnerHref: whatsapp.winnerHref,
      }),
    ).toBe(whatsapp.siteHref);
    expect(whatsapp.siteHref).toContain(encodeURIComponent("Hi Shavit, I found you on shavitc.com"));
    expect(whatsapp.siteHref).not.toContain("completed");
  });
});
