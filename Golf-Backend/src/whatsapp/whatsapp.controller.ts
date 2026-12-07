import { Body, Controller, ForbiddenException, Get, Headers, HttpCode, Logger, Post, Query, Req, Res, UnauthorizedException } from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { normalizePhone } from '../common/phone.util';
import { AppConfigService } from '../config/app-config.service';
import { BotInput, WhatsappBotService } from './whatsapp-bot.service';
import { WhatsappService } from './whatsapp.service';

interface WaMessage {
  id: string;
  from: string;
  type: string;
  text?: { body: string };
  interactive?: {
    type: 'button_reply' | 'list_reply';
    button_reply?: { id: string; title: string };
    list_reply?: { id: string; title: string; description?: string };
  };
  button?: { payload?: string; text?: string };
}

interface WaWebhookBody {
  object?: string;
  entry?: Array<{
    changes?: Array<{
      field?: string;
      value?: {
        contacts?: Array<{ wa_id: string; profile?: { name?: string } }>;
        messages?: WaMessage[];
        statuses?: Array<{ status: string; recipient_id: string; errors?: Array<{ code: number; title: string }> }>;
      };
    }>;
  }>;
}

@SkipThrottle()
@Controller('webhooks/whatsapp')
export class WhatsappController {
  private readonly logger = new Logger(WhatsappController.name);
  /** Meta retries deliveries — remember recent message ids to avoid double replies. */
  private readonly seen = new Map<string, number>();
  /** Process one guest's messages strictly in order. */
  private readonly queues = new Map<string, Promise<void>>();

  constructor(
    private readonly config: AppConfigService,
    private readonly wa: WhatsappService,
    private readonly bot: WhatsappBotService,
  ) {}

  /** GET /api/webhooks/whatsapp — Meta verification handshake */
  @Get()
  verify(
    @Query('hub.mode') mode: string,
    @Query('hub.verify_token') token: string,
    @Query('hub.challenge') challenge: string,
    @Res() res: Response,
  ) {
    const expected = this.config.whatsappVerifyToken;
    if (mode === 'subscribe' && expected && token === expected) {
      this.logger.log('Webhook verified by Meta');
      return res.status(200).type('text/plain').send(challenge);
    }
    throw new ForbiddenException('Webhook verification failed');
  }

  /** POST /api/webhooks/whatsapp — incoming messages */
  @Post()
  @HttpCode(200)
  receive(@Req() req: Request & { rawBody?: Buffer }, @Headers('x-hub-signature-256') signature: string, @Body() body: WaWebhookBody) {
    if (!this.wa.verifySignature(req.rawBody, signature)) {
      throw new UnauthorizedException('Invalid signature');
    }
    if (body?.object !== 'whatsapp_business_account') return { received: true };

    for (const entry of body.entry ?? []) {
      for (const change of entry.changes ?? []) {
        const value = change.value;
        if (!value) continue;

        for (const s of value.statuses ?? []) {
          if (s.status === 'failed') this.logger.warn(`Delivery failed: ${JSON.stringify(s.errors ?? [])}`);
        }

        for (const m of value.messages ?? []) {
          if (this.isDuplicate(m.id)) continue;
          const phone = normalizePhone(`+${m.from}`);
          if (!phone) continue;
          const profileName = value.contacts?.find((c) => c.wa_id === m.from)?.profile?.name;
          const input = this.parse(m);
          void this.wa.markRead(m.id);
          this.enqueue(phone, () => this.bot.handle(phone, profileName, input));
        }
      }
    }
    // Acknowledge immediately; replies are sent asynchronously.
    return { received: true };
  }

  private parse(m: WaMessage): BotInput {
    if (m.type === 'text' && m.text?.body) return { kind: 'text', text: m.text.body };
    if (m.type === 'interactive') {
      const r = m.interactive?.button_reply ?? m.interactive?.list_reply;
      if (r?.id) return { kind: 'reply', id: r.id, title: r.title };
    }
    if (m.type === 'button') {
      const payload = m.button?.payload || m.button?.text;
      if (payload) return payload.includes(':') ? { kind: 'reply', id: payload } : { kind: 'text', text: payload };
    }
    return { kind: 'other', type: m.type };
  }

  private enqueue(phone: string, task: () => Promise<void>) {
    const prev = this.queues.get(phone) ?? Promise.resolve();
    const next = prev
      .then(task)
      .catch((err) => this.logger.error(`Webhook task failed: ${(err as Error).message}`))
      .finally(() => {
        if (this.queues.get(phone) === next) this.queues.delete(phone);
      });
    this.queues.set(phone, next);
  }

  private isDuplicate(id: string): boolean {
    const now = Date.now();
    if (this.seen.size > 5000) {
      for (const [k, t] of this.seen) if (now - t > 10 * 60_000) this.seen.delete(k);
    }
    if (this.seen.has(id)) return true;
    this.seen.set(id, now);
    return false;
  }
}
