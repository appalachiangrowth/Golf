import { Injectable, Logger } from '@nestjs/common';
import { Membership } from '@prisma/client';
import { AppConfigService } from '../config/app-config.service';
import { formatDateShort, formatTimeRange } from '../common/time.util';
import { BookingWithRelations } from '../common/types';
import { WhatsappService } from './whatsapp.service';
import { SettingsService } from '../content/settings.service';
import * as msg from './messages';

/**
 * Business-initiated WhatsApp messages (confirmations, receipts, reminders).
 *
 * WhatsApp only allows free-form messages within 24 hours of the guest's
 * last message. For guests who book on the website without ever messaging
 * you, configure approved templates (WHATSAPP_TEMPLATE_* in .env) and they
 * are used automatically; otherwise a free-form text is attempted.
 */
@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    private readonly wa: WhatsappService,
    private readonly config: AppConfigService,
    private readonly settings: SettingsService,
  ) {}

  /** False in development when no WhatsApp token is configured. */
  get enabled(): boolean {
    return this.wa.isConfigured;
  }

  private async send(to: string | null, kind: Parameters<AppConfigService['template']>[0], params: string[], text: string): Promise<boolean> {
    if (!to) return false; // e.g. a walk-in guest with no WhatsApp number
    const template = this.config.template(kind);
    if (template) {
      const ok = await this.wa.sendTemplate(to, template, params);
      if (ok) return true;
      this.logger.warn(`Template ${template} failed, falling back to text`);
    }
    return this.wa.sendText(to, text);
  }

  /** Template params: {{1}} name, {{2}} booking code, {{3}} room, {{4}} date, {{5}} time, {{6}} total */
  bookingConfirmed(b: BookingWithRelations) {
    return this.send(
      b.user.phone,
      'BOOKING_CONFIRMED',
      [b.user.firstName, b.bookingCode, b.room.name, formatDateShort(b.bookingDate), formatTimeRange(b.startHour, b.durationHours), msg.usd(b.totalAmount)],
      msg.bookingTicket(this.settings.all(), b),
    );
  }

  /** Template params: {{1}} name, {{2}} booking code, {{3}} room, {{4}} date, {{5}} time */
  bookingCancelled(b: BookingWithRelations) {
    return this.send(
      b.user.phone,
      'BOOKING_CANCELLED',
      [b.user.firstName, b.bookingCode, b.room.name, formatDateShort(b.bookingDate), formatTimeRange(b.startHour, b.durationHours)],
      msg.cancellationReceipt(this.settings.all(), b),
    );
  }

  /** Template params: {{1}} name, {{2}} room, {{3}} time, {{4}} booking code */
  bookingReminder(b: BookingWithRelations) {
    return this.send(
      b.user.phone,
      'BOOKING_REMINDER',
      [b.user.firstName, b.room.name, formatTimeRange(b.startHour, b.durationHours), b.bookingCode],
      msg.reminderMessage(this.settings.all(), b),
    );
  }

  /** Template params: {{1}} name, {{2}} plan, {{3}} expiry date */
  membershipActivated(m: Membership & { user: { firstName: string; lastName: string; phone: string | null } }) {
    return this.send(
      m.user.phone,
      'MEMBERSHIP_ACTIVATED',
      [m.user.firstName, m.planName, m.expiresAt.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })],
      msg.membershipWelcome(this.settings.all(), m),
    );
  }

  /** Template params: {{1}} name, {{2}} package */
  lessonReceived(phone: string, input: { firstName: string; packageTitle: string; preferredDate?: string | null; preferredTime?: string | null }) {
    return this.send(phone, 'LESSON_RECEIVED', [input.firstName, input.packageTitle], msg.lessonReceived(this.settings.all(), input));
  }

  /** Fire-and-forget helper: never lets a notification failure bubble up. */
  background(task: Promise<unknown>, label: string) {
    task.catch((err) => this.logger.error(`${label} failed: ${(err as Error).message}`));
  }
}
