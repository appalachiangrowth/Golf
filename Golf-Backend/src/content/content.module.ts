import { Global, Module } from '@nestjs/common';
import { ContentController } from './content.controller';
import { SettingsService } from './settings.service';

@Global()
@Module({
  controllers: [ContentController],
  providers: [SettingsService],
  exports: [SettingsService],
})
export class ContentModule {}
