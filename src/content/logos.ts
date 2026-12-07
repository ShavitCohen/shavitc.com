import type { StaticImageData } from "next/image";

import align from "@/assets/logos/align.svg";
import bigid from "@/assets/logos/bigid.png";
import conifers from "@/assets/logos/conifers.png";
import elementor from "@/assets/logos/elementor.svg";
import fortscale from "@/assets/logos/fortscale.png";
import guesty from "@/assets/logos/guesty.png";
import hpSitescope from "@/assets/logos/hp-sitescope.svg";
import my6sense from "@/assets/logos/my6sense.png";
import playbuzz from "@/assets/logos/playbuzz.svg";
import tikal from "@/assets/logos/tikal.png";
import velora from "@/assets/logos/velora.svg";
import visitOrg from "@/assets/logos/visit-org.png";

export type CareerLogo = {
  src: string | StaticImageData;
  width: number;
  height: number;
  alt: string;
};

/**
 * Official company marks, keyed by career branch id.
 * Provenance is listed in src/assets/logos/SOURCES.md.
 */
export const careerLogos: Record<string, CareerLogo> = {
  tikal: { src: tikal, width: 333, height: 109, alt: "Tikal logo" },
  velora: { src: velora, width: 1200, height: 188, alt: "Velora logo" },
  conifers: { src: conifers, width: 404, height: 80, alt: "Conifers logo" },
  elementor: { src: elementor, width: 400, height: 70, alt: "Elementor logo" },
  visitorg: { src: visitOrg, width: 800, height: 330, alt: "Visit.Org logo" },
  bigid: { src: bigid, width: 284, height: 122, alt: "BigID logo" },
  align: { src: align, width: 1267, height: 270, alt: "Align Technologies logo" },
  guesty: { src: guesty, width: 127, height: 40, alt: "Guesty logo" },
  playbuzz: { src: playbuzz, width: 271, height: 65, alt: "Playbuzz logo" },
  "hp-sitescope": { src: hpSitescope, width: 100, height: 100, alt: "HP logo" },
  fortscale: { src: fortscale, width: 378, height: 77, alt: "Fortscale logo" },
  my6sense: { src: my6sense, width: 512, height: 144, alt: "My6Sense logo" },
};

export const WORDMARK_FALLBACK_IDS = [] as const;

export function logoSrc(logo: CareerLogo): string {
  return typeof logo.src === "string" ? logo.src : logo.src.src;
}
