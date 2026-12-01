import { features } from "@/config/features";

/**
 * Site-wide config. Feature switches live in `features.ts` and are
 * re-exported here so UI can import a single `site` object
 * (`site.features.testimonials`), as specified in the UX direction.
 */
export const site = {
  features,
} as const;

export type SiteConfig = typeof site;
