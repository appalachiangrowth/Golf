import { Module } from '@nestjs/common';
import { AvailabilityController, BookingsController } from './bookings.controller';
import { BookingsService } from './bookings.service';

@Module({
  controllers: [AvailabilityController, BookingsController],
  providers: [BookingsService],
  exports: [BookingsService],
})
export class BookingsModule {}
