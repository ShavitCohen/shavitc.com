import { features } from "@/config/features";

/**
 * Stub testimonials slot. Renders nothing while the feature switch is off.
 * Must never include testimonial quotes or source material.
 */
export function Testimonials() {
  if (!features.testimonials) {
    return null;
  }

  return <section aria-labelledby="testimonials-heading" />;
}
