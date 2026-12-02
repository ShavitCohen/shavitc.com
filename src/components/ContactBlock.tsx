"use client";

import type { ContactContent } from "@/content/types";
import { useMergeProgressContext } from "@/context/MergeProgress";

export function ContactBlock({ contact }: { contact: ContactContent }) {
  const { complete } = useMergeProgressContext();
  return (
    <section
      className="section"
      aria-labelledby="contact-heading"
      id="contact"
      data-rail={complete ? "ink" : undefined}
    >
      <h2 id="contact-heading" className="type-h2">
        {contact.heading}
      </h2>
      <p className="type-dek">{contact.intro}</p>
      <div className="contact-email-row">
        <div className="rail-seg" aria-hidden="true" />
        <span className="rail-dot rail-dot--end" aria-hidden="true" />
        <a
          className="contact-email type-display-l"
          href={contact.mailto}
          data-complete={complete ? "true" : "false"}
        >
          <EmailText email={contact.email} />
        </a>
      </div>
      <p className="type-meta">{contact.location}</p>
      <p className="contact-links">
        {contact.links.map((link) => (
          <a className="type-meta" key={link.href} href={link.href} rel="noreferrer">
            {link.label}
          </a>
        ))}
      </p>
    </section>
  );
}

/** Visible address with a break hint after the @ (hello@<wbr>shavitc.com). */
function EmailText({ email }: { email: string }) {
  const at = email.indexOf("@");
  if (at < 0) return <span className="contact-email__text">{email}</span>;
  return (
    <span className="contact-email__text">
      {email.slice(0, at + 1)}
      <wbr />
      {email.slice(at + 1)}
    </span>
  );
}
