import { visibleSocials } from "@/content/socials";
import type { SocialId, SocialLink } from "@/content/types";

const ICONS: Record<SocialId, { viewBox: string; d: string }> = {
  github: {
    viewBox: "0 0 24 24",
    d: "M12 2C6.48 2 2 6.58 2 12.26c0 4.52 2.87 8.35 6.84 9.71.5.1.68-.22.68-.48 0-.24-.01-.87-.01-1.71-2.78.62-3.37-1.37-3.37-1.37-.45-1.18-1.11-1.5-1.11-1.5-.91-.64.07-.63.07-.63 1 .07 1.53 1.06 1.53 1.06.89 1.57 2.34 1.12 2.91.86.09-.66.35-1.12.63-1.37-2.22-.26-4.56-1.14-4.56-5.07 0-1.12.39-2.03 1.03-2.75-.1-.26-.45-1.3.1-2.7 0 0 .84-.27 2.75 1.05A9.3 9.3 0 0 1 12 7.5c.85 0 1.71.12 2.51.34 1.9-1.32 2.74-1.05 2.74-1.05.56 1.4.21 2.44.1 2.7.64.72 1.03 1.63 1.03 2.75 0 3.94-2.34 4.8-4.57 5.06.36.32.68.94.68 1.9 0 1.37-.01 2.47-.01 2.81 0 .26.18.58.69.48A10.03 10.03 0 0 0 22 12.26C22 6.58 17.52 2 12 2z",
  },
  instagram: {
    viewBox: "0 0 24 24",
    d: "M8 3h8a5 5 0 0 1 5 5v8a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5V8a5 5 0 0 1 5-5zm0 2a3 3 0 0 0-3 3v8a3 3 0 0 0 3 3h8a3 3 0 0 0 3-3V8a3 3 0 0 0-3-3H8zm9.2 1.3a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 0 1 0-2.4zM12 8.2A3.8 3.8 0 1 1 12 15.8 3.8 3.8 0 0 1 12 8.2zm0 2a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6z",
  },
  facebook: {
    viewBox: "0 0 24 24",
    d: "M14.5 8.5V6.8c0-.7.5-1 1.2-1h1.3V3h-2.3C12 3 11 5 11 6.7v1.8H9v2.7h2V21h3.5v-9.8h2.3l.3-2.7h-2.6z",
  },
  linkedin: {
    viewBox: "0 0 24 24",
    d: "M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12zM7.12 20.45H3.56V9h3.56v11.45zM22.23 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.46c.98 0 1.77-.77 1.77-1.73V1.73C24 .77 23.21 0 22.23 0z",
  },
};

function SocialIcon({ id }: { id: SocialId }) {
  const icon = ICONS[id];
  return (
    <svg className="socials__icon" viewBox={icon.viewBox} aria-hidden="true" focusable="false">
      <path d={icon.d} fill="currentColor" />
    </svg>
  );
}

export function SocialLinks({
  socials,
  className,
  compact = false,
}: {
  socials: SocialLink[];
  className?: string;
  /** Icon-only, with the label kept for the accessible name (used in the HUD). */
  compact?: boolean;
}) {
  const links = visibleSocials(socials);
  if (links.length === 0) return null;
  const classes = ["socials", compact ? "socials--compact" : "", className ?? ""].filter(Boolean).join(" ");
  return (
    <ul className={classes}>
      {links.map((link) => (
        <li key={link.id}>
          <a href={link.href} rel="me noopener noreferrer" target="_blank">
            <SocialIcon id={link.id} />
            <span className="socials__label">{link.label}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}
