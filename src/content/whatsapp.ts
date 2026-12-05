/** Build a wa.me chat link with a prefilled message. The number is digits only, no plus. */
export function whatsappHref(number: string, text: string): string {
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}

const PLACEHOLDER = /^(?:0{6,}|1234567890|placeholder|todo|<[^>]+>)$/i;

/** True when the value is not a real international number (digits, 8–15 long). */
export function isPlaceholderWhatsAppNumber(number: string): boolean {
  return !/^\d{8,15}$/.test(number) || PLACEHOLDER.test(number);
}
