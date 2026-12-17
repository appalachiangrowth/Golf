import { Module } from '@nestjs/common';
import { PaymentSettingsService } from './payment-settings.service';

/** Encrypted gateway credentials. Checkout, webhook and admin routes are registered in BookingsModule. */
@Module({
  providers: [PaymentSettingsService],
  exports: [PaymentSettingsService],
})
export class PaymentSettingsModule {}
