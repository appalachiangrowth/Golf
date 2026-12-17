import { Module } from '@nestjs/common';
import { AdminPaymentsController } from '../payments/admin-payments.controller';
import { CheckoutService } from '../payments/checkout.service';
import { PaymentSettingsModule } from '../payments/payment-settings.module';
import { PaymentWebhooksController, PaymentsController } from '../payments/payments.controller';
import { AvailabilityController, BookingsController } from './bookings.controller';
import { BookingsService } from './bookings.service';

@Module({
  imports: [PaymentSettingsModule],
  controllers: [AvailabilityController, BookingsController, PaymentsController, PaymentWebhooksController, AdminPaymentsController],
  providers: [BookingsService, CheckoutService],
  exports: [BookingsService, CheckoutService],
})
export class BookingsModule {}
