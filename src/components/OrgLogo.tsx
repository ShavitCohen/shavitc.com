import { careerLogos, logoSrc } from "@/content/logos";
import type { CareerBranch } from "@/content/types";

/** Official company mark, monochrome via --logo-filter, or a typographic wordmark. */
export function OrgLogo({ branch }: { branch: CareerBranch }) {
  const logo = careerLogos[branch.id];
  if (!logo) {
    return <span className="level__wordmark">{branch.org}</span>;
  }
  return (
    // SVGs and rasters both go through <img> so the CSS filter can tint them;
    // next/image does not apply reliably to SVG marks.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className="level__logo"
      src={logoSrc(logo)}
      alt={logo.alt}
      width={logo.width}
      height={logo.height}
      loading="lazy"
      decoding="async"
    />
  );
}
