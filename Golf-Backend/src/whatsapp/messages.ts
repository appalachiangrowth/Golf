/**
 * WhatsApp message copy — kept in one place so the tone stays consistent
 * across the bot, notifications and reminders. Brand name, policy wording,
 * membership price and discounts come from the editable site settings.
 */
import { Membership } from '@prisma/client';
import { fullName } from '../common/phone.util';
import { formatDateLong, formatDateShort, formatTimeRange } from '../common/time.util';
import { BookingWithRelations } from '../common/types';
import { singleLineAddress } from '../content/contact.util';
import type { SiteContentData } from '../content/content.defaults';

export const usd = (n: number) => `$${n.toLocaleString('en-US')}`;

const hrs = (n: number) => `${n} hr${n === 1 ? '' : 's'}`;
const longDate = (d: Date) => d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

/** "📍 address / 📞 phone / ✉️ email" — whichever the admin has filled in. */
export function contactLines(s: SiteContentData): string[] {
  const c = s.contact;
  return [
    c.address ? `📍 ${singleLineAddress(c.address)}` : '',
    c.phone ? `📞 ${c.phone}` : '',
    c.email ? `✉️ ${c.email}` : '',
  ].filter(Boolean);
}

function withContact(s: SiteContentData, lines: string[]): string[] {
  const contact = contactLines(s);
  return contact.length ? [...lines, '', ...contact] : lines;
}

const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const hourText = (h: number) => (h === 0 || h === 24 ? '12 AM' : h < 12 ? `${h} AM` : h === 12 ? '12 PM' : `${h - 12} PM`);

/** "Mon–Fri: 10 AM – 11 PM" style lines, Monday first, consecutive identical days grouped. */
export function hoursLines(s: SiteContentData): string[] {
  const order = [1, 2, 3, 4, 5, 6, 0];
  const label = (day: number) => {
    const d = s.hours.days.find((x) => x.day === day);
    return !d || d.closed ? 'Closed' : `${hourText(d.open)} – ${hourText(d.close)}`;
  };
  const out: string[] = [];
  let start = 0;
  for (let i = 1; i <= order.length; i++) {
    if (i < order.length && label(order[i]) === label(order[start])) continue;
    const a = DAY_SHORT[order[start]];
    const b = DAY_SHORT[order[i - 1]];
    out.push(`${a === b ? a : `${a}–${b}`}: ${label(order[start])}`);
    start = i;
  }
  return out;
}

export function contactInfo(s: SiteContentData): string {
  const lines = [`📍 *${s.brand.name} — Visit & Contact*`, ''];
  const c = s.contact;
  if (c.address) lines.push(`*Address:* ${singleLineAddress(c.address)}`);
  if (c.phone) lines.push(`*Phone:* ${c.phone}`);
  if (c.email) lines.push(`*Email:* ${c.email}`);
  if (c.mapUrl) lines.push(`*Directions:* ${c.mapUrl}`);
  lines.push('', '*Opening hours*', ...hoursLines(s));
  if (s.hours.note) lines.push(`_${s.hours.note}_`);
  return lines.join('\n');
}

export function bookingTicket(s: SiteContentData, b: BookingWithRelations, heading = 'Booking Confirmed'): string {
  const lines = [
    `⛳ *${s.brand.name} — ${heading}*`,
    '',
    `*Booking ID:* ${b.bookingCode}`,
    `*Room:* ${b.room.name}`,
    `*Date:* ${formatDateLong(b.bookingDate)}`,
    `*Time:* ${formatTimeRange(b.startHour, b.durationHours)} (${hrs(b.durationHours)})`,
    `*Clubs:* ${b.clubRental ? `Rental (+${usd(s.pricing.clubRentalFee)})` : 'Bringing my own'}`,
  ];
  if (b.discountAmount > 0) lines.push(`*Member discount:* −${usd(b.discountAmount)}`);
  lines.push(`*Total:* ${usd(b.totalAmount)}${b.paymentStatus === 'PAID' ? ' (paid online)' : ''}`, '', `_${s.policies.cancellation}_`, '', 'Show this message at the front desk. See you on the tee!');
  return withContact(s, lines).join('\n');
}

export function cancellationReceipt(s: SiteContentData, b: BookingWithRelations): string {
  return withContact(s, [
    `*${s.brand.name} — Booking Cancelled*`,
    '',
    `*Booking ID:* ${b.bookingCode}`,
    `*Room:* ${b.room.name}`,
    `*Date:* ${formatDateShort(b.bookingDate)} · ${formatTimeRange(b.startHour, b.durationHours)}`,
    '',
    b.isLateCancellation
      ? `This cancellation was made less than 3 hours before your start time. ${s.policies.cancellation}`
      : b.paymentStatus === 'PAID'
        ? 'You paid for this booking online. Our team will contact you about your refund.'
        : 'Your booking has been cancelled at no charge.',
    '',
    'Reply *Book* any time to reserve a new slot.',
  ]).join('\n');
}

export function reminderMessage(s: SiteContentData, b: BookingWithRelations): string {
  return withContact(s, [
    `⏰ *See you soon, ${b.user.firstName}!*`,
    '',
    `Your ${b.room.name} session at ${s.brand.name} starts today at *${formatTimeRange(b.startHour, b.durationHours)}*.`,
    `Booking ID: ${b.bookingCode} · Total ${usd(b.totalAmount)}`,
    b.clubRental
      ? 'Your rental clubs will be ready at the bay.'
      : `Remember to bring your clubs (or rent ours for ${usd(s.pricing.clubRentalFee)}).`,
    '',
    `_${s.policies.cancellation}_`,
  ]).join('\n');
}

function discountLines(s: SiteContentData): string[] {
  const d = s.membership.discounts;
  const p = s.pricing;
  const fmt = (h: number) => (h === 0 ? '12 AM' : h < 12 ? `${h} AM` : h === 12 ? '12 PM' : `${h - 12} PM`);
  return [
    `• Off-Peak (before ${fmt(p.standardStartHour)}): ${usd(d.offPeak)} off / hr`,
    `• Standard (${fmt(p.standardStartHour)} – ${fmt(p.peakStartHour)}): ${usd(d.standard)} off / hr`,
    `• Peak (${fmt(p.peakStartHour)} onwards): ${usd(d.peak)} off / hr`,
  ];
}

export function membershipWelcome(s: SiteContentData, m: Membership & { user: { firstName: string; lastName: string } }): string {
  return withContact(s, [
    `✨ *Welcome to the ${s.brand.name} Club, ${m.user.firstName}.*`,
    '',
    `Your *${m.planName}* is active until *${longDate(m.expiresAt)}*.`,
    '',
    '*Your member pricing (applied automatically):*',
    ...discountLines(s),
    ...(s.membership.guestsPerMember ? [`• Up to ${s.membership.guestsPerMember} guests per member`] : []),
    '',
    'Reply *Book* to reserve your first member session.',
  ]).join('\n');
}

export function membershipInfo(s: SiteContentData, active: Membership | null, siteUrl: string): string {
  if (active) {
    return [
      '✨ *Your membership is active*',
      '',
      `${active.planName} · valid until ${longDate(active.expiresAt)}`,
      '',
      '*Member pricing is applied automatically:*',
      ...discountLines(s),
    ].join('\n');
  }
  return [
    `*${s.membership.planName} — ${usd(s.membership.price)}*`,
    s.membership.term,
    '',
    '*Hourly member discount*',
    ...discountLines(s),
    ...s.membership.perks.map((p) => `• ${p}`),
    '',
    `Become a member: ${siteUrl}/memberships/`,
  ].join('\n');
}

export function lessonReceived(
  s: SiteContentData,
  input: { firstName: string; packageTitle: string; preferredDate?: string | null; preferredTime?: string | null },
): string {
  const when = input.preferredDate ? ` for ${formatDateShort(input.preferredDate)}${input.preferredTime ? ` at ${input.preferredTime}` : ''}` : '';
  return withContact(s, [
    `⛳ *${s.brand.name} — Lesson Request Received*`,
    '',
    `Thank you, ${input.firstName}. We have your request for *${input.packageTitle}*${when}.`,
    `Our ${s.lessons.coachName} will be in touch shortly to confirm your time.`,
  ]).join('\n');
}

export function displayName(b: BookingWithRelations): string {
  return fullName(b.user);
}
