import { Injectable, Logger } from '@nestjs/common';
import { createHmac, timingSafeEqual } from 'crypto';
import { AppConfigService } from '../config/app-config.service';
import { maskPhone, toWhatsappId } from '../common/phone.util';

export interface ReplyButton {
  id: string;
  title: string;
}

export interface ListRow {
  id: string;
  title: string;
  description?: string;
}

export interface ListSection {
  title?: string;
  rows: ListRow[];
}

/** Meta limits for interactive messages. */
const LIMITS = {
  body: 1024,
  header: 60,
  footer: 60,
  buttonTitle: 20,
  buttonId: 256,
  listButton: 20,
  sectionTitle: 24,
  rowTitle: 24,
  rowDescription: 72,
  rowsTotal: 10,
  text: 4096,
};

function clip(value: string, max: number): string {
  const v = value ?? '';
  return v.length <= max ? v : `${v.slice(0, max - 1)}…`;
}

/**
 * Thin client for the Meta WhatsApp Cloud API (Graph API).
 * Every send method resolves to true/false and never throws, so a WhatsApp
 * outage can never break a booking.
 */
@Injectable()
export class WhatsappService {
  private readonly logger = new Logger(WhatsappService.name);
  private warnedUnconfigured = false;

  constructor(private readonly config: AppConfigService) {}

  get isConfigured(): boolean {
    return this.config.whatsappConfigured;
  }

  private get endpoint(): string {
    return `https://graph.facebook.com/${this.config.whatsappApiVersion}/${this.config.whatsappPhoneNumberId}/messages`;
  }

  private async post(to: string, payload: Record<string, unknown>, label: string): Promise<boolean> {
    if (!this.isConfigured) {
      if (!this.warnedUnconfigured) {
        this.logger.warn('WhatsApp is not configured (WHATSAPP_ACCESS_TOKEN / WHATSAPP_PHONE_NUMBER_ID missing) — messages are logged, not sent.');
        this.warnedUnconfigured = true;
      }
      this.logger.debug(`[dev] ${label} → ${maskPhone(to)}: ${JSON.stringify(payload).slice(0, 500)}`);
      return false;
    }
    try {
      const res = await fetch(this.endpoint, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.config.whatsappToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ messaging_product: 'whatsapp', recipient_type: 'individual', to: toWhatsappId(to), ...payload }),
        signal: AbortSignal.timeout(10_000),
      });
      if (!res.ok) {
        const text = await res.text();
        this.logger.error(`WhatsApp ${label} to ${maskPhone(to)} failed (${res.status}): ${text.slice(0, 500)}`);
        return false;
      }
      return true;
    } catch (err) {
      this.logger.error(`WhatsApp ${label} to ${maskPhone(to)} errored: ${(err as Error).message}`);
      return false;
    }
  }

  sendText(to: string, body: string): Promise<boolean> {
    return this.post(to, { type: 'text', text: { preview_url: true, body: clip(body, LIMITS.text) } }, 'text');
  }

  /** Up to 3 reply buttons. */
  sendButtons(to: string, body: string, buttons: ReplyButton[], opts: { header?: string; footer?: string } = {}): Promise<boolean> {
    return this.post(
      to,
      {
        type: 'interactive',
        interactive: {
          type: 'button',
          ...(opts.header ? { header: { type: 'text', text: clip(opts.header, LIMITS.header) } } : {}),
          body: { text: clip(body, LIMITS.body) },
          ...(opts.footer ? { footer: { text: clip(opts.footer, LIMITS.footer) } } : {}),
          action: {
            buttons: buttons.slice(0, 3).map((b) => ({
              type: 'reply',
              reply: { id: clip(b.id, LIMITS.buttonId), title: clip(b.title, LIMITS.buttonTitle) },
            })),
          },
        },
      },
      'buttons',
    );
  }

  /** List message — max 10 rows in total across all sections. */
  sendList(
    to: string,
    body: string,
    buttonText: string,
    sections: ListSection[],
    opts: { header?: string; footer?: string } = {},
  ): Promise<boolean> {
    let remaining = LIMITS.rowsTotal;
    const safeSections = sections
      .map((s) => {
        const rows = s.rows.slice(0, Math.max(0, remaining));
        remaining -= rows.length;
        return {
          ...(s.title ? { title: clip(s.title, LIMITS.sectionTitle) } : {}),
          rows: rows.map((r) => ({
            id: clip(r.id, 200),
            title: clip(r.title, LIMITS.rowTitle),
            ...(r.description ? { description: clip(r.description, LIMITS.rowDescription) } : {}),
          })),
        };
      })
      .filter((s) => s.rows.length > 0);
    // Meta requires section titles when there is more than one section
    if (safeSections.length > 1) safeSections.forEach((s, i) => ((s as { title?: string }).title ??= `Options ${i + 1}`));
    return this.post(
      to,
      {
        type: 'interactive',
        interactive: {
          type: 'list',
          ...(opts.header ? { header: { type: 'text', text: clip(opts.header, LIMITS.header) } } : {}),
          body: { text: clip(body, LIMITS.body) },
          ...(opts.footer ? { footer: { text: clip(opts.footer, LIMITS.footer) } } : {}),
          action: { button: clip(buttonText, LIMITS.listButton), sections: safeSections },
        },
      },
      'list',
    );
  }

  /** Approved template with positional body parameters ({{1}}, {{2}} …). */
  sendTemplate(to: string, name: string, bodyParams: string[], language = this.config.whatsappTemplateLang): Promise<boolean> {
    return this.post(
      to,
      {
        type: 'template',
        template: {
          name,
          language: { code: language },
          ...(bodyParams.length
            ? { components: [{ type: 'body', parameters: bodyParams.map((text) => ({ type: 'text', text: clip(text, 1024) })) }] }
            : {}),
        },
      },
      `template:${name}`,
    );
  }

  /** Blue ticks + typing feel. */
  async markRead(messageId: string): Promise<void> {
    if (!this.isConfigured) return;
    try {
      await fetch(this.endpoint, {
        method: 'POST',
        headers: { Authorization: `Bearer ${this.config.whatsappToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ messaging_product: 'whatsapp', status: 'read', message_id: messageId }),
        signal: AbortSignal.timeout(5_000),
      });
    } catch {
      /* non-critical */
    }
  }

  /**
   * Verifies Meta's X-Hub-Signature-256 header. If WHATSAPP_APP_SECRET is not
   * set, verification is skipped (handy in development).
   */
  verifySignature(rawBody: Buffer | undefined, signatureHeader: string | undefined): boolean {
    const secret = this.config.whatsappAppSecret;
    if (!secret) return true;
    if (!rawBody || !signatureHeader?.startsWith('sha256=')) return false;
    const expected = createHmac('sha256', secret).update(rawBody).digest('hex');
    const given = signatureHeader.slice('sha256='.length);
    if (given.length !== expected.length) return false;
    return timingSafeEqual(Buffer.from(given, 'hex'), Buffer.from(expected, 'hex'));
  }
}
