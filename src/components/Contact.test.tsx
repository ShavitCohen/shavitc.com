import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { Contact } from "@/components/Contact";
import { contact, socials, uiStrings, whatsapp } from "@/content";

const html = renderToStaticMarkup(<Contact contact={contact} whatsapp={whatsapp} ui={uiStrings} socials={socials} />);

test("WhatsApp is the primary button, before email, and email is the secondary button", () => {
  const primary = html.indexOf("btn btn--primary btn--xl contact__whatsapp");
  const secondary = html.indexOf("btn btn--secondary contact__email");
  expect(primary).toBeGreaterThan(-1);
  expect(secondary).toBeGreaterThan(primary);
  expect(html).toContain(whatsapp.siteHref);
  expect(html).toContain(contact.mailto);
});

test("WhatsApp is also in the social row", () => {
  const row = html.slice(html.indexOf('class="socials'));
  expect(row).toContain(whatsapp.siteHref);
});
