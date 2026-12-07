/**
 * Business contact helpers (mirrors Golf-Backend/src/content/contact.util.ts).
 * The phone is shown the way it is saved in the Admin Panel, e.g. "(540) 378-6402";
 * links always use E.164 ("tel:+15403786402").
 */

export interface ContactFields {
  phone: string;
  email: string;
  address: string;
  mapUrl: string;
}

export interface BusinessContact {
  phone: string;
  /** "tel:+15403786402" — empty when no phone is set */
  phoneHref: string;
  email: string;
  /** "mailto:info@…" — empty when no email is set */
  emailHref: string;
  /** as entered (may contain line breaks) */
  address: string;
  /** one line: "200 E 4th St, Salem, VA 24153" */
  addressLine: string;
  /** the admin's map link, or a Google Maps search built from the address */
  mapHref: string;
  hasAny: boolean;
}

/** "540 378 6402" / "+1 540-378-6402" → "(540) 378-6402"; other numbers are kept as typed. */
export function formatPhoneDisplay(input: string): string {
  const raw = input.trim().replace(/\s+/g, " ");
  const digits = raw.replace(/\D/g, "");
  let us: string | null = null;
  if (digits.length === 11 && digits.startsWith("1")) us = digits.slice(1);
  else if (digits.length === 10 && !raw.startsWith("+")) us = digits;
  return us ? `(${us.slice(0, 3)}) ${us.slice(3, 6)}-${us.slice(6)}` : raw;
}

/** E.164 — 10-digit numbers are treated as US (+1). */
export function phoneE164(input: string): string {
  const raw = (input ?? "").trim();
  const digits = raw.replace(/\D/g, "");
  if (digits.length < 7) return "";
  if (!raw.startsWith("+") && digits.length === 10) return `+1${digits}`;
  return `+${digits}`;
}

export const telHref = (phone: string) => (phoneE164(phone) ? `tel:${phoneE164(phone)}` : "");
export const mailHref = (email: string) => (email.trim() ? `mailto:${email.trim()}` : "");
export const singleLineAddress = (address: string) => address.trim().replace(/\s*\n\s*/g, ", ");
export const mapSearchUrl = (address: string) =>
  singleLineAddress(address) ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(singleLineAddress(address))}` : "";

export function businessContact(c: ContactFields): BusinessContact {
  const phone = c.phone.trim();
  const email = c.email.trim();
  const address = c.address.trim();
  return {
    phone,
    phoneHref: telHref(phone),
    email,
    emailHref: mailHref(email),
    address,
    addressLine: singleLineAddress(address),
    mapHref: c.mapUrl.trim() || mapSearchUrl(address),
    hasAny: !!(phone || email || address),
  };
}

/** Best-effort parse of "200 E 4th St, Salem, VA 24153" for structured data. */
export function parseUsAddress(address: string) {
  const line = singleLineAddress(address);
  const m = line.match(/^(.*?),\s*([^,]+?),\s*([A-Z]{2})\s+(\d{5}(?:-\d{4})?)$/);
  return m
    ? { streetAddress: m[1], addressLocality: m[2], addressRegion: m[3], postalCode: m[4], addressCountry: "US" }
    : { streetAddress: line };
}
