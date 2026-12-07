/**
 * Business-contact helpers shared by the CMS validator and the WhatsApp
 * message templates. The admin can type a phone number in any reasonable
 * format; US numbers are stored in the clean "(540) 378-6402" style and
 * every link uses the E.164 form ("tel:+15403786402").
 */

export const DEFAULT_PHONE = '(540) 378-6402';
export const DEFAULT_ADDRESS = '200 E 4th St, Salem, VA 24153';
export const DEFAULT_EMAIL = 'info@salemgolfzone.com';
export const DEFAULT_MAP_URL = mapSearchUrl(DEFAULT_ADDRESS);

/** "540 378 6402" / "5403786402" / "+1 540-378-6402" → "(540) 378-6402". Other numbers are kept as typed. */
export function formatPhoneDisplay(input: string): string {
  const raw = input.trim().replace(/\s+/g, ' ');
  const digits = raw.replace(/\D/g, '');
  let us: string | null = null;
  if (digits.length === 11 && digits.startsWith('1')) us = digits.slice(1);
  else if (digits.length === 10 && !raw.startsWith('+')) us = digits;
  return us ? `(${us.slice(0, 3)}) ${us.slice(3, 6)}-${us.slice(6)}` : raw;
}

/** E.164 for tel: links — 10-digit numbers are treated as US (+1). Returns '' when there is no usable number. */
export function phoneE164(input: string): string {
  const raw = (input ?? '').trim();
  const digits = raw.replace(/\D/g, '');
  if (digits.length < 7) return '';
  if (raw.startsWith('+')) return `+${digits}`;
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith('1')) return `+${digits}`;
  return `+${digits}`;
}

export function telLink(input: string): string {
  const e164 = phoneE164(input);
  return e164 ? `tel:${e164}` : '';
}

/** Google Maps search link for a street address. */
export function mapSearchUrl(address: string): string {
  const q = address.trim().replace(/\s*\n\s*/g, ', ');
  return q ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}` : '';
}

export function singleLineAddress(address: string): string {
  return address.trim().replace(/\s*\n\s*/g, ', ');
}
