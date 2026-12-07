import { Controller, Get, Header } from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';
import { RoomsService } from '../rooms/rooms.service';
import { SettingsService } from './settings.service';

@SkipThrottle()
@Controller('content')
export class ContentController {
  constructor(
    private readonly settings: SettingsService,
    private readonly rooms: RoomsService,
  ) {}

  /** GET /api/content — every website section + active rooms, used by the public site */
  @Get()
  @Header('Cache-Control', 'no-store')
  async all() {
    const rooms = await this.rooms.listActive();
    return { content: this.settings.all(), rooms: rooms.map((r) => this.rooms.serialize(r)) };
  }
}
