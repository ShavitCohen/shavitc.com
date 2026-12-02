import type { SocialLink } from "@/content/types";

/** Social profiles that have a URL and should be rendered. Empty hrefs stay hidden. */
export function visibleSocials(socials: SocialLink[]): SocialLink[] {
  return socials.filter((link) => link.href.length > 0);
}
