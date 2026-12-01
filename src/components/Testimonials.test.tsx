import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { Testimonials } from "@/components/Testimonials";
import { features } from "@/config/features";

test("renders nothing when the testimonials switch is off", () => {
  expect(features.testimonials).toBe(false);
  expect(renderToStaticMarkup(<Testimonials />)).toBe("");
});
