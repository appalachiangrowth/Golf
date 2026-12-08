import { existsSync } from 'fs';
import { basename, join } from 'path';
import { Controller, Get, Header } from '@nestjs/common';
import { AppConfigService } from '../config/app-config.service';
import { SkipThrottle } from '@nestjs/throttler';
import { RoomsService } from '../rooms/rooms.service';
import { SettingsService } from './settings.service';

@SkipThrottle()
@Controller('content')
export class ContentController {
  constructor(
    private readonly settings: SettingsService,
    private readonly rooms: RoomsService,
    private readonly config: AppConfigService,
  ) {}

  /** Drops slideshow entries whose uploaded file no longer exists, so the site never shows a broken image. */
  private liveSlides(slides: string[]): string[] {
    return slides.filter((src) => {
      const m = /^\/(?:api\/)?uploads\/(.+)$/.exec(src);
      return !m || existsSync(join(this.config.uploadDir, basename(m[1])));
    });
  }

  /** GET /api/content — every website section + active rooms, used by the public site */
  @Get()
  @Header('Cache-Control', 'no-store')
  async all() {
    const rooms = await this.rooms.listActive();
    const content = this.settings.all();
    const slides = this.liveSlides(content.hero.slides);
    return {
      content: slides.length === content.hero.slides.length ? content : { ...content, hero: { ...content.hero, slides } },
      rooms: rooms.map((r) => this.rooms.serialize(r)),
    };
  }
}
