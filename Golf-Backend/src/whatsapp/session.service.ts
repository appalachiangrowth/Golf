import { Injectable } from '@nestjs/common';
import { Prisma, WhatsappStep } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

/** Conversation state kept between WhatsApp messages. */
export interface BotPayload {
  roomSlug?: string;
  date?: string;
  startHour?: number;
  durationHours?: number;
  clubRental?: boolean;
  firstName?: string;
  lastName?: string;
  profileName?: string;
  timesPage?: number;
  cancelCode?: string;
}

export interface BotSession {
  step: WhatsappStep;
  payload: BotPayload;
}

/** Idle conversations reset after 30 minutes. */
const SESSION_TTL_MS = 30 * 60 * 1000;

@Injectable()
export class SessionService {
  constructor(private readonly prisma: PrismaService) {}

  async get(phone: string): Promise<BotSession> {
    const row = await this.prisma.whatsappSession.findUnique({ where: { phone } });
    if (!row || row.expiresAt.getTime() < Date.now()) return { step: 'IDLE', payload: {} };
    return { step: row.step, payload: (row.payload ?? {}) as BotPayload };
  }

  async save(phone: string, step: WhatsappStep, payload: BotPayload): Promise<void> {
    const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
    const json = payload as unknown as Prisma.InputJsonValue;
    await this.prisma.whatsappSession.upsert({
      where: { phone },
      create: { phone, step, payload: json, expiresAt },
      update: { step, payload: json, expiresAt },
    });
  }

  reset(phone: string): Promise<void> {
    return this.save(phone, 'IDLE', {});
  }

  /** Removes sessions idle for more than a day (run by the scheduler). */
  async purgeStale(): Promise<number> {
    const { count } = await this.prisma.whatsappSession.deleteMany({
      where: { expiresAt: { lt: new Date(Date.now() - 24 * 60 * 60 * 1000) } },
    });
    return count;
  }
}
