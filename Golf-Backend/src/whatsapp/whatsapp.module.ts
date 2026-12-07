import { Module } from '@nestjs/common';
import { BookingsModule } from '../bookings/bookings.module';
import { MembershipsModule } from '../memberships/memberships.module';
import { RemindersService } from './reminders.service';
import { SessionService } from './session.service';
import { WhatsappBotService } from './whatsapp-bot.service';
import { WhatsappController } from './whatsapp.controller';

/** Inbound webhook, conversational booking bot and scheduled reminders. */
@Module({
  imports: [BookingsModule, MembershipsModule],
  controllers: [WhatsappController],
  providers: [SessionService, WhatsappBotService, RemindersService],
  exports: [RemindersService],
})
export class WhatsappModule {}
