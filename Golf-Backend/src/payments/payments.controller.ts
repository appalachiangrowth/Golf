import { BadRequestException, Body, Controller, Get, Header, Headers, HttpCode, Logger, Param, Post, Req } from '@nestjs/common';
import { SkipThrottle, Throttle } from '@nestjs/throttler';
import type { Request } from 'express';
import Stripe from 'stripe';
import { CheckoutService } from './checkout.service';
import { AppConfigService } from '../config/app-config.service';
import { PaymentRefDto } from './dto';
import { PayPalEvent } from './gateways/paypal.gateway';
import { SquareEvent } from './gateways/square.gateway';
import { PaymentSettingsService } from './payment-settings.service';

@Controller('payments')
export class PaymentsController {
  constructor(
    private readonly settings: PaymentSettingsService,
    private readonly checkout: CheckoutService,
  ) {}

  /** GET /api/payments/config — what the booking window needs; never any secret */
  @Get('config')
  @Header('Cache-Control', 'no-store')
  config() {
    return this.settings.publicConfig();
  }

  /** GET /api/payments/status/:ref — the guest's return page after paying */
  @Get('status/:ref')
  @Header('Cache-Control', 'no-store')
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  status(@Param() { ref }: PaymentRefDto) {
    return this.checkout.status(ref);
  }

  /** POST /api/payments/cancel { ref } — the guest left the payment page without paying */
  @Post('cancel')
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  cancel(@Body() { ref }: PaymentRefDto) {
    return this.checkout.abandon(ref);
  }
}

type RawRequest = Request & { rawBody?: Buffer };

/**
 * POST /api/webhooks/{stripe,square,paypal}. Signatures are checked against the exact bytes
 * received: main.ts creates the app with `rawBody: true`, which keeps them on req.rawBody
 * (Nest's equivalent of express.raw()).
 *
 * An unverified request gets 400. If something fails on our side the answer is 5xx, and the
 * provider delivers the event again. Duplicates are harmless: confirming is idempotent.
 */
@Controller('webhooks')
export class PaymentWebhooksController {
  private readonly logger = new Logger(PaymentWebhooksController.name);

  constructor(
    private readonly settings: PaymentSettingsService,
    private readonly checkout: CheckoutService,
    private readonly config: AppConfigService,
  ) {}

  private reject(provider: string): never {
    this.logger.warn(`Rejected a ${provider} webhook that could not be verified`);
    throw new BadRequestException('Invalid webhook');
  }

  @Post('stripe')
  @HttpCode(200)
  @SkipThrottle()
  async stripe(@Req() req: RawRequest, @Headers('stripe-signature') signature?: string) {
    if (!req.rawBody || !signature) throw new BadRequestException('Invalid webhook');
    const gateway = await this.settings.gateway('stripe');
    let event: Stripe.Event | null = null;
    try {
      event = gateway?.verifyWebhook(req.rawBody, signature) ?? null;
    } catch (err) {
      if (!(err instanceof Stripe.errors.StripeSignatureVerificationError)) throw err;
    }
    if (!gateway || !event) this.reject('Stripe');
    await this.checkout.handleStripe(event, gateway.mode);
    return { received: true };
  }

  @Post('square')
  @HttpCode(200)
  @SkipThrottle()
  async square(@Req() req: RawRequest, @Headers('x-square-hmacsha256-signature') signature?: string) {
    if (!req.rawBody || !signature) throw new BadRequestException('Invalid webhook');
    const gateway = await this.settings.gateway('square');
    if (!gateway?.verifyWebhook(req.rawBody, signature, this.config.webhookUrl('square'))) this.reject('Square');
    await this.checkout.handleSquare(req.body as SquareEvent);
    return { received: true };
  }

  /** Verifying means a call to PayPal, so unlike the others this endpoint is rate-limited. */
  @Post('paypal')
  @HttpCode(200)
  @Throttle({ default: { limit: 120, ttl: 60_000 } })
  async paypal(@Req() req: RawRequest) {
    if (!req.rawBody) throw new BadRequestException('Invalid webhook');
    const h = (name: string) => req.get(`paypal-${name}`);
    const gateway = await this.settings.gateway('paypal');
    const verified = await gateway?.verifyWebhook(req.rawBody, {
      authAlgo: h('auth-algo'),
      certUrl: h('cert-url'),
      transmissionId: h('transmission-id'),
      transmissionSig: h('transmission-sig'),
      transmissionTime: h('transmission-time'),
    });
    if (!verified) this.reject('PayPal');
    await this.checkout.handlePayPal(req.body as PayPalEvent);
    return { received: true };
  }
}
