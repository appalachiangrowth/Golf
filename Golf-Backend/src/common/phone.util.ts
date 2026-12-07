/**
 * Phone helpers. Every phone is stored in E.164 form (+15551234567) so that
 * bookings made on the website and on WhatsApp land on the same User.
 */

const E164_RE = /^\+[1-9]\d{7,14}$/;

/**
 * Normalises user input to E.164. Accepts "+1 (555) 123-4567",
 * "0015551234567" or "15551234567" (country code required).
 * Returns null when the number cannot be valid.
 */
export function normalizePhone(input: unknown): string | null {
  if (typeof input !== 'string') return null;
  let raw = input.trim();
  if (!raw) return null;
  if (raw.startsWith('00')) raw = `+${raw.slice(2)}`;
  const hasPlus = raw.startsWith('+');
  const digits = raw.replace(/\D/g, '');
  const e164 = `+${digits}`;
  if (!hasPlus && digits.length < 8) return null;
  return E164_RE.test(e164) ? e164 : null;
}

export function isE164(value: unknown): boolean {
  return typeof value === 'string' && E164_RE.test(value);
}

/** WhatsApp Cloud API expects the number without the leading "+". */
export function toWhatsappId(phone: string): string {
  return phone.replace(/^\+/, '');
}

/** "+15551234567" → "+1 ••• ••• 4567" — for logs. */
export function maskPhone(phone: string): string {
  return phone.length > 6 ? `${phone.slice(0, 3)}•••${phone.slice(-4)}` : '•••';
}

export function splitName(full: string): { firstName: string; lastName: string } {
  const parts = full.trim().replace(/\s+/g, ' ').split(' ').filter(Boolean);
  const [firstName = '', ...rest] = parts;
  return { firstName, lastName: rest.join(' ') };
}

export function fullName(user: { firstName: string; lastName: string }): string {
  return `${user.firstName} ${user.lastName}`.trim();
}
