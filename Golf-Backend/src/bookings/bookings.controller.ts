import { Body, Controller, Get, Headers, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { splitName } from '../common/phone.util';
import { CheckoutService } from '../payments/checkout.service';
import { BookingsService } from './bookings.service';
import { AvailabilityQueryDto, ByPhoneQueryDto, CancelBookingDto, CreateBookingDto, QuoteDto } from './dto';

@Controller('availability')
export class AvailabilityController {
  constructor(private readonly bookings: BookingsService) {}

  /** GET /api/availability?roomId=room-1&date=2026-12-08 */
  @Get()
  get(@Query() q: AvailabilityQueryDto) {
    return this.bookings.availability(q.roomId, q.date);
  }
}

@Controller('bookings')
export class BookingsController {
  constructor(
    private readonly bookings: BookingsService,
    private readonly checkout: CheckoutService,
  ) {}

  /** POST /api/bookings/quote — live price (member pricing if the phone has an active membership) */
  @Post('quote')
  @HttpCode(200)
  quote(@Body() dto: QuoteDto) {
    return this.bookings.quote({
      roomRef: dto.roomId,
      startHour: dto.startHour,
      durationHours: dto.durationHours,
      clubRental: dto.clubRental,
      phone: dto.phone,
    });
  }

  /**
   * POST /api/bookings — create a web booking. When online payment is on, the booking is
   * PENDING and `checkoutUrl` is the Stripe page to send the guest to. The server decides
   * this, so a booking can't skip payment, and the price is always calculated here.
   */
  @Post()
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  async create(@Body() dto: CreateBookingDto, @Headers('origin') origin?: string) {
    const names = dto.firstName ? { firstName: dto.firstName, lastName: dto.lastName ?? '' } : dto.name ? splitName(dto.name) : {};
    const { booking, quote, checkoutUrl } = await this.checkout.book(
      {
        roomRef: dto.roomId,
        date: dto.date,
        startHour: dto.startHour,
        durationHours: dto.durationHours,
        clubRental: dto.clubRental,
        phone: dto.phone,
        email: dto.email,
        source: 'WEB',
        ...names,
      },
      origin,
    );
    return { booking: this.bookings.serialize(booking), pricing: quote, checkoutUrl };
  }

  /** GET /api/bookings/by-phone?phone=+15551234567 */
  @Get('by-phone')
  byPhone(@Query() q: ByPhoneQueryDto) {
    return this.bookings.byPhone(q.phone);
  }

  /** PATCH /api/bookings/SGZ-1042/cancel  { phone } */
  @Patch(':bookingCode/cancel')
  async cancel(@Param('bookingCode') code: string, @Body() dto: CancelBookingDto) {
    const booking = await this.bookings.cancel(code, { phone: dto.phone });
    return {
      booking: this.bookings.serialize(booking),
      lateCancellation: booking.isLateCancellation,
      message: booking.isLateCancellation
        ? 'Cancelled less than 3 hours before start — a 1-hour charge may apply.'
        : booking.paymentStatus === 'PAID'
          ? 'Booking cancelled. Our team will contact you about your refund.'
          : 'Booking cancelled.',
    };
  }
}
