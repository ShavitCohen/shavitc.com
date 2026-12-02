import { expect, test } from "vitest";
import { features } from "@/config/features";

test("testimonials feature switch is off by default", () => {
  expect(features.testimonials).toBe(false);
});
