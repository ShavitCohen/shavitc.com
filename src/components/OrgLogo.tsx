import { careerLogos, logoSrc } from "@/content/logos";
import type { CareerBranch } from "@/content/types";

/**
 * Official company mark, monochrome via --logo-filter, or a typographic wordmark.
 * When a live company website is known, the mark is a link. The visible company
 * name is omitted when a logo is present; the name stays in a visually hidden
 * span (accessible name, heading text, SEO).
 */
export function OrgLogo({ branch }: { branch: CareerBranch }) {
  const logo = careerLogos[branch.id];
  const name = logo ? <span className="visually-hidden">{branch.org}</span> : null;
  const mark = logo ? (
    // SVGs and rasters both go through <img> so the CSS filter can tint them;
    // next/image does not apply reliably to SVG marks.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className="level__logo"
      src={logoSrc(logo)}
      alt=""
      width={logo.width}
      height={logo.height}
      loading="lazy"
      decoding="async"
    />
  ) : (
    <span className="level__wordmark">{branch.org}</span>
  );

  if (!branch.website) {
    return (
      <>
        {mark}
        {name}
      </>
    );
  }

  return (
    <a
      className="level__logo-link"
      href={branch.website}
      target="_blank"
      rel="noopener noreferrer"
    >
      {mark}
      {name}
    </a>
  );
}
