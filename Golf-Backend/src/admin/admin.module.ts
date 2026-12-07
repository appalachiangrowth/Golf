import { Module } from '@nestjs/common';
import { BookingsModule } from '../bookings/bookings.module';
import { LessonsModule } from '../lessons/lessons.module';
import { MembershipsModule } from '../memberships/memberships.module';
import { WhatsappModule } from '../whatsapp/whatsapp.module';
import { AdminController } from './admin.controller';
import { AdminGuard } from './admin.guard';

@Module({
  imports: [BookingsModule, LessonsModule, MembershipsModule, WhatsappModule],
  controllers: [AdminController],
  providers: [AdminGuard],
})
export class AdminModule {}
