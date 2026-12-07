import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { addDays } from '../common/time.util';
import { BookingsService } from '../bookings/bookings.service';
import { MembershipsService } from '../memberships/memberships.service';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from './notifications.service';
import { SessionService } from './session.service';

/** Reminders go out for bookings starting within this window (~3 hours). */
const REMINDER_WINDOW_MS = 3 * 60 * 60 * 1000 + 15 * 60 * 1000;

@Injectable()
export class RemindersService {
  private readonly logger = new Logger(RemindersService.name);
  private running = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly bookings: BookingsService,
    private readonly notifications: NotificationsService,
    private readonly memberships: MembershipsService,
    private readonly sessions: SessionService,
  ) {}

  /**
   * Every 15 minutes: WhatsApp a reminder for CONFIRMED bookings that start
   * in about 3 hours and have not been reminded yet.
   */
  @Cron('*/15 * * * *', { name: 'booking-reminders' })
  async sendReminders(): Promise<number> {
    if (this.running) return 0;
    this.running = true;
    let sent = 0;
    try {
      const today = this.bookings.today();
      const candidates = await this.prisma.booking.findMany({
        where: { status: 'CONFIRMED', reminderSent: false, bookingDate: { in: [today, addDays(today, 1)] } },
        include: { room: true, user: true },
      });
      const now = Date.now();
      for (const b of candidates) {
        const startsAt = this.bookings.startsAt(b).getTime();
        const msUntil = startsAt - now;
        if (msUntil <= 0 || msUntil > REMINDER_WINDOW_MS) continue;

        // Claim the reminder atomically so parallel instances never double-send.
        const claim = await this.prisma.booking.updateMany({ where: { id: b.id, reminderSent: false }, data: { reminderSent: true } });
        if (claim.count !== 1) continue;

        // Booked inside the window? The confirmation already covers it.
        if (b.createdAt.getTime() > startsAt - REMINDER_WINDOW_MS) continue;

        const ok = await this.notifications.bookingReminder(b);
        if (ok || !this.notifications.enabled) sent++;
        else if (msUntil > 60 * 60 * 1000) {
          // let the next run retry while there is still time
          await this.prisma.booking.update({ where: { id: b.id }, data: { reminderSent: false } });
        }
      }
      if (sent) this.logger.log(`Sent ${sent} booking reminder(s)`);
    } catch (err) {
      this.logger.error(`Reminder run failed: ${(err as Error).message}`);
    } finally {
      this.running = false;
    }
    return sent;
  }

  /** Hourly housekeeping: expire memberships, purge stale bot sessions. */
  @Cron(CronExpression.EVERY_HOUR, { name: 'housekeeping' })
  async housekeeping() {
    try {
      await this.memberships.expireOld();
      await this.sessions.purgeStale();
    } catch (err) {
      this.logger.error(`Housekeeping failed: ${(err as Error).message}`);
    }
  }
}
