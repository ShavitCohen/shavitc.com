/**
 * Testimonials data. Empty at launch. This file must never contain
 * source letters, private mail, or quote text from private files.
 */
export type Testimonial = {
  quote: string;
  name: string;
  role?: string;
  organisation?: string;
};

export const testimonials: Testimonial[] = [];
