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
      <div className="contact-rail">
        <div className="rail-seg" aria-hidden="true" />
        <h2 id="contact-heading" className="type-h2">
          {contact.heading}
        </h2>
        <p className="type-dek">{contact.intro}</p>
        <div className="contact-email-row">
          <span className="rail-dot rail-dot--end" aria-hidden="true" />
          <a
            className="contact-email type-display-l"
            href={contact.mailto}
            data-complete={complete ? "true" : "false"}
          >
            {contact.email}
          </a>
        </div>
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
