import "server-only";

import raw from "../../content/site.json";
import { parseSiteContent } from "@/content/parse-site";

/**
 * Typed site content. The only source is the static file `content/site.json`.
 * There is no CMS, no back office, and no runtime editing. `parseSiteContent`
 * throws if the JSON does not match the schema, so a bad file fails unit
 * tests and the production build.
 */
export const site = parseSiteContent(raw);

export const features = site.features;
export const hero = site.hero;
export const about = site.about;
export const careerRoots = site.career.roots;
export const careerBranches = site.career.branches;
export const products = site.products;
export const skillChain = site.skillChain;
export const contact = site.contact;
export const whatsapp = site.whatsapp;
export const socials = site.socials;
export const footer = site.footer;
export const uiStrings = site.uiStrings;
export const testimonials = site.testimonials;

export const VIA_TIKAL_IDS = careerBranches
  .filter((branch) => branch.viaTikal)
  .map((branch) => branch.id);

/**
 * The site shows experience newest first (Tikal first, My6Sense last).
 * `content/site.json` keeps the frozen chronological order; this is the
 * only place the display order is decided. Level numbers count down, so the
 * newest role is the highest level.
 */
export const careerNewestFirst = careerBranches
  .map((branch, index) => ({ ...branch, level: index + 1 }))
  .reverse();
