import { MotionToggle } from "@/components/MotionToggle";
import { SocialLinks } from "@/components/SocialLinks";
import type { FooterContent, SocialLink, UiStrings } from "@/content/types";

export function SiteFooter({
  footer,
  ui,
  socials,
}: {
  footer: FooterContent;
  ui: UiStrings;
  socials: SocialLink[];
}) {
  return (
    <footer className="footer">
      <p>{footer.copyright}</p>
      <SocialLinks socials={socials} className="footer__socials" />
      <MotionToggle label={ui.motionLabel} />
    </footer>
  );
}
