import { MotionToggle } from "@/components/MotionToggle";
import type { FooterContent, UiStrings } from "@/content/types";

export function SiteFooter({ footer, ui }: { footer: FooterContent; ui: UiStrings }) {
  return (
    <footer className="footer">
      <p>{footer.copyright}</p>
      <MotionToggle label={ui.motionLabel} />
    </footer>
  );
}
