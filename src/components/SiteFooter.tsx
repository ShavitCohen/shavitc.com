import type { FooterContent } from "@/content/types";

export function SiteFooter({ footer }: { footer: FooterContent }) {
  return (
    <footer className="footer">
      <p>{footer.copyright}</p>
    </footer>
  );
}
