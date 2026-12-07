import { SocialIcon, SocialLinks } from "@/components/SocialLinks";
import type { ContactContent, SocialLink, UiStrings, WhatsAppContent } from "@/content/types";

export function Contact({
  contact,
  whatsapp,
  ui,
  socials,
}: {
  contact: ContactContent;
  whatsapp: WhatsAppContent;
  ui: UiStrings;
  socials: SocialLink[];
}) {
  return (
    <section className="contact" id="contact" aria-labelledby="contact-title">
      <p className="contact__kicker pixel">{ui.contactKicker}</p>
      <h2 id="contact-title" className="contact__title">
        {contact.heading}
      </h2>
      <p className="contact__prompt">{ui.contactPrompt}</p>
      <a
        className="btn btn--primary btn--xl contact__whatsapp"
        href={whatsapp.siteHref}
        target="_blank"
        rel="noopener noreferrer"
      >
        <SocialIcon id="whatsapp" />
        <span>{whatsapp.ctaLabel}</span>
        <span className="btn__arrow" aria-hidden="true">
          →
        </span>
      </a>
      <p className="contact__intro">{contact.intro}</p>
      <a className="btn btn--secondary contact__email" href={contact.mailto}>
        <span className="contact__email-lead">Or email</span> {contact.email}
      </a>
      <div className="contact__links">
        <SocialLinks socials={socials} />
        {contact.links.length > 0 ? (
          <ul className="contact__more">
            {contact.links.map((link) => (
              <li key={link.href}>
                <a href={link.href}>{link.label}</a>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      <p className="contact__location">{contact.location}</p>
    </section>
  );
}
