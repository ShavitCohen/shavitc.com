import { describe, expect, test } from "vitest";
import { isPlaceholderWhatsAppNumber, whatsappHref } from "@/content/whatsapp";

describe("whatsappHref", () => {
  test("encodes the prefilled message on a wa.me link", () => {
    expect(whatsappHref("972545801898", "Hi Shavit, I found you on shavitc.com")).toBe(
      "https://wa.me/972545801898?text=Hi%20Shavit%2C%20I%20found%20you%20on%20shavitc.com",
    );
  });

  test("rejects placeholder numbers", () => {
    expect(isPlaceholderWhatsAppNumber("972545801898")).toBe(false);
    expect(isPlaceholderWhatsAppNumber("<NUMBER>")).toBe(true);
    expect(isPlaceholderWhatsAppNumber("00000000")).toBe(true);
    expect(isPlaceholderWhatsAppNumber("todo")).toBe(true);
  });
});
