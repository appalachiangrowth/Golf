import { Controller, Get } from '@nestjs/common';
import { PricingService } from '../pricing/pricing.service';
import { RoomsService } from './rooms.service';

@Controller('rooms')
export class RoomsController {
  constructor(
    private readonly rooms: RoomsService,
    private readonly pricing: PricingService,
  ) {}

  /** GET /api/rooms — active simulator rooms + pricing rules */
  @Get()
  async list() {
    const rooms = await this.rooms.listActive();
    return { rooms: rooms.map((r) => this.rooms.serialize(r)), pricing: this.pricing.rules() };
  }
}
