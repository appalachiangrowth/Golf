import { BadRequestException, Body, Controller, Get, Header, Headers, HttpCode, Logger, Param, Post, Req } from '@nestjs/common';
import { SkipThrottle, Throttle } from '@nestjs/throttler';
import type { Request } from 'express';
import Stripe from 'stripe';
import { CheckoutService } from './checkout.service';
import { PaymentRefDto } from './dto';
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

  /** GET /api/payments/status/:ref — the guest's return page after Stripe */
  @Get('status/:ref')
  @Header('Cache-Control', 'no-store')
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  status(@Param() { ref }: PaymentRefDto) {
    return this.checkout.status(ref);
  }

  /** POST /api/payments/cancel { ref } — the guest left the Stripe page without paying */
  @Post('cancel')
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  cancel(@Body() { ref }: PaymentRefDto) {
    return this.checkout.abandon(ref);
  }
}

/**
 * POST /api/webhooks/stripe. The signature is checked against the exact bytes Stripe
 * sent: main.ts creates the app with `rawBody: true`, which keeps them on req.rawBody
 * (Nest's equivalent of express.raw()).
 */
@SkipThrottle()
@Controller('webhooks/stripe')
export class StripeWebhookController {
  private readonly logger = new Logger(StripeWebhookController.name);

  constructor(
    private readonly settings: PaymentSettingsService,
    private readonly checkout: CheckoutService,
  ) {}

  @Post()
  @HttpCode(200)
  async receive(@Req() req: Request & { rawBody?: Buffer }, @Headers('stripe-signature') signature?: string) {
    if (!req.rawBody || !signature) throw new BadRequestException('Invalid webhook');
    let verified: Awaited<ReturnType<PaymentSettingsService['constructStripeEvent']>>;
    try {
      verified = await this.settings.constructStripeEvent(req.rawBody, signature);
    } catch (err) {
      if (!(err instanceof Stripe.errors.StripeSignatureVerificationError)) throw err; // our own problem: 5xx makes Stripe retry
      this.logger.warn('Rejected a Stripe webhook with an invalid signature');
      throw new BadRequestException('Invalid webhook');
    }
    if (!verified) throw new BadRequestException('Invalid webhook');
    // A failure here returns 500 and Stripe delivers the event again
    await this.checkout.handleEvent(verified.event, verified.mode);
    return { received: true };
  }
}
