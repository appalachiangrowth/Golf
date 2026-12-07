import { Module } from '@nestjs/common';
import { BookingsModule } from '../bookings/bookings.module';
import { LessonsModule } from '../lessons/lessons.module';
import { MembershipsModule } from '../memberships/memberships.module';
import { WhatsappModule } from '../whatsapp/whatsapp.module';
import { AdminUsersService } from './admin-users.service';
import { AdminCmsController } from './admin-cms.controller';
import { AdminController } from './admin.controller';

@Module({
  imports: [BookingsModule, LessonsModule, MembershipsModule, WhatsappModule],
  controllers: [AdminController, AdminCmsController],
  providers: [AdminUsersService],
})
export class AdminModule {}
