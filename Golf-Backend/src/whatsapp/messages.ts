/**
 * WhatsApp message copy — kept in one place so the tone stays consistent
 * (quiet, premium, concise) across the bot, notifications and reminders.
 */
import { Membership } from '@prisma/client';
import {
  BRAND_NAME,
  CANCELLATION_POLICY,
  MEMBER_HOURLY_DISCOUNT,
  MEMBERSHIP_PERKS,
  MEMBERSHIP_PRICE,
  MEMBERSHIP_TERM,
} from '../common/business.constants';
import { fullName } from '../common/phone.util';
import { formatDateLong, formatDateShort, formatTimeRange } from '../common/time.util';
import { BookingWithRelations } from '../common/types';

export const usd = (n: number) => `$${n.toLocaleString('en-US')}`;

const hrs = (n: number) => `${n} hr${n === 1 ? '' : 's'}`;

export function bookingTicket(b: BookingWithRelations, heading = 'Booking Confirmed'): string {
  const lines = [
    `⛳ *${BRAND_NAME} — ${heading}*`,
    '',
    `*Booking ID:* ${b.bookingCode}`,
    `*Room:* ${b.room.name}`,
    `*Date:* ${formatDateLong(b.bookingDate)}`,
    `*Time:* ${formatTimeRange(b.startHour, b.durationHours)} (${hrs(b.durationHours)})`,
    `*Clubs:* ${b.clubRental ? `Rental (+${usd(10)})` : 'Bringing my own'}`,
  ];
  if (b.discountAmount > 0) lines.push(`*Member discount:* −${usd(b.discountAmount)}`);
  lines.push(`*Total:* ${usd(b.totalAmount)}`, '', `_${CANCELLATION_POLICY}_`, '', 'Show this message at the front desk. See you on the tee!');
  return lines.join('\n');
}

export function cancellationReceipt(b: BookingWithRelations): string {
  const lines = [
    `*${BRAND_NAME} — Booking Cancelled*`,
    '',
    `*Booking ID:* ${b.bookingCode}`,
    `*Room:* ${b.room.name}`,
    `*Date:* ${formatDateShort(b.bookingDate)} · ${formatTimeRange(b.startHour, b.durationHours)}`,
    '',
  ];
  lines.push(
    b.isLateCancellation
      ? `This cancellation was made less than 3 hours before your start time. ${CANCELLATION_POLICY}`
      : 'Your booking has been cancelled at no charge.',
  );
  lines.push('', 'Reply *Book* any time to reserve a new slot.');
  return lines.join('\n');
}

export function reminderMessage(b: BookingWithRelations): string {
  return [
    `⏰ *See you soon, ${b.user.firstName}!*`,
    '',
    `Your ${b.room.name} session starts today at *${formatTimeRange(b.startHour, b.durationHours)}*.`,
    `Booking ID: ${b.bookingCode} · Total ${usd(b.totalAmount)}`,
    b.clubRental ? 'Your rental clubs will be ready at the bay.' : 'Remember to bring your clubs (or rent ours for $10).',
    '',
    `_${CANCELLATION_POLICY}_`,
  ].join('\n');
}

export function membershipWelcome(m: Membership & { user: { firstName: string; lastName: string } }): string {
  return [
    `✨ *Welcome to the ${BRAND_NAME} Club, ${m.user.firstName}.*`,
    '',
    `Your *${m.planName}* is active until *${m.expiresAt.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}*.`,
    '',
    '*Your member pricing (applied automatically):*',
    `• Off-Peak (before 12 PM): ${usd(MEMBER_HOURLY_DISCOUNT.offPeak)} off / hr`,
    `• Standard (12 – 5 PM): ${usd(MEMBER_HOURLY_DISCOUNT.standard)} off / hr`,
    `• Peak (5 PM onwards): ${usd(MEMBER_HOURLY_DISCOUNT.peak)} off / hr`,
    '• Up to 2 guests per member',
    '',
    'Reply *Book* to reserve your first member session.',
  ].join('\n');
}

export function membershipInfo(active: Membership | null, siteUrl: string): string {
  if (active) {
    return [
      '✨ *Your membership is active*',
      '',
      `${active.planName} · valid until ${active.expiresAt.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}`,
      '',
      `Member pricing is applied automatically: ${usd(MEMBER_HOURLY_DISCOUNT.offPeak)} off / hr Off-Peak & Standard, ${usd(MEMBER_HOURLY_DISCOUNT.peak)} off / hr at Peak.`,
    ].join('\n');
  }
  return [
    `*${BRAND_NAME} Annual Membership — ${usd(MEMBERSHIP_PRICE)}*`,
    MEMBERSHIP_TERM,
    '',
    '*Hourly member discount*',
    `• Off-Peak: ${usd(MEMBER_HOURLY_DISCOUNT.offPeak)} off / hr`,
    `• Standard: ${usd(MEMBER_HOURLY_DISCOUNT.standard)} off / hr`,
    `• Peak: ${usd(MEMBER_HOURLY_DISCOUNT.peak)} off / hr`,
    ...MEMBERSHIP_PERKS.map((p) => `• ${p}`),
    '',
    `Become a member: ${siteUrl}/memberships/`,
  ].join('\n');
}

export function lessonReceived(input: { firstName: string; packageTitle: string; preferredDate?: string | null; preferredTime?: string | null }): string {
  const when = input.preferredDate ? ` for ${formatDateShort(input.preferredDate)}${input.preferredTime ? ` at ${input.preferredTime}` : ''}` : '';
  return [
    `⛳ *${BRAND_NAME} — Lesson Request Received*`,
    '',
    `Thank you, ${input.firstName}. We have your request for *${input.packageTitle}*${when}.`,
    'Our PGA Professional will be in touch shortly to confirm your time.',
  ].join('\n');
}

export function displayName(b: BookingWithRelations): string {
  return fullName(b.user);
}
