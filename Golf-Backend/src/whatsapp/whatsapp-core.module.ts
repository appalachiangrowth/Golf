import { Global, Module } from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { WhatsappService } from './whatsapp.service';

/** Outbound WhatsApp messaging, shared by every feature module. */
@Global()
@Module({
  providers: [WhatsappService, NotificationsService],
  exports: [WhatsappService, NotificationsService],
})
export class WhatsappCoreModule {}
