import { Injectable, NotFoundException } from '@nestjs/common';
import { Room } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

@Injectable()
export class RoomsService {
  constructor(private readonly prisma: PrismaService) {}

  listActive(): Promise<Room[]> {
    return this.prisma.room.findMany({ where: { isActive: true }, orderBy: [{ sortOrder: 'asc' }, { hourlyRate: 'asc' }] });
  }

  /**
   * Resolves a room from its UUID, its slug (`room-2`) or the website's
   * legacy id (`bay-2`).
   */
  async resolve(ref: string): Promise<Room> {
    const value = (ref ?? '').trim();
    const slug = value.replace(/^bay-/, 'room-');
    const room = UUID_RE.test(value)
      ? await this.prisma.room.findUnique({ where: { id: value } })
      : await this.prisma.room.findUnique({ where: { slug } });
    if (!room || !room.isActive) throw new NotFoundException('Simulator room not found');
    return room;
  }

  serialize(room: Room) {
    return {
      id: room.id,
      slug: room.slug,
      name: room.name,
      shortName: room.name.replace('Simulator ', ''),
      hourlyRate: room.hourlyRate,
      minPlayers: room.minPlayers,
      maxPlayers: room.maxPlayers,
      features: room.features,
      isActive: room.isActive,
    };
  }
}
