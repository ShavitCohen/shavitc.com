import type { ContactContent, UiStrings } from "@/content/types";

export function Contact({ contact, ui }: { contact: ContactContent; ui: UiStrings }) {
  return (
    <section className="contact" id="contact" aria-labelledby="contact-title">
      <p className="contact__kicker pixel">{ui.contactKicker}</p>
      <h2 id="contact-title" className="contact__title">
        {contact.heading}
      </h2>
      <p className="contact__prompt">{ui.contactPrompt}</p>
      <a className="contact__email" href={contact.mailto}>
        {contact.email}
      </a>
      <p className="contact__intro">{contact.intro}</p>
      <ul className="contact__links">
        {contact.links.map((link) => (
          <li key={link.href}>
            <a href={link.href}>{link.label}</a>
          </li>
        ))}
      </ul>
      <p className="contact__location">{contact.location}</p>
    </section>
  );
}
