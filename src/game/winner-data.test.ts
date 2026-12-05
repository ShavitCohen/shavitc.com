import { describe, expect, test } from "vitest";
import { whatsapp } from "@/content";
import { winnerNote, winnerShareLine, winnerHeadline, winnerWhatsAppHref } from "@/game/winner-data";

describe("Player 1 mode copy", () => {
  test("the WhatsApp button matches the site content (number and prefilled message)", () => {
    expect(winnerWhatsAppHref).toBe(whatsapp.winnerHref);
    expect(winnerWhatsAppHref).toBe(
      "https://wa.me/972545801898?text=" + encodeURIComponent("Hey Shavit, I completed the game on your website, you are awesome!!!"),
    );
  });

  test("the approved texts", () => {
    expect(winnerHeadline).toBe("Welcome back, Player 1");
    expect(winnerNote).toBe(
      "Thank you for completing the game. Now you know some facts no one else does. You're welcome to reach out and say hi.",
    );
    expect(winnerShareLine).toBe("I know Shavit better than LinkedIn does");
  });
});
