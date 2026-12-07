/**
 * Seeds the three Lucky Shot simulator rooms. Safe to run any number of
 * times — every room is upserted by its slug.
 *
 *   npx prisma db seed
 */
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const EXTRA_TIME = 'You will be able to add 30 additional minutes when booking your appointment';

const ROOMS = [
  {
    slug: 'room-1',
    name: 'Simulator Room #1',
    hourlyRate: 45,
    minPlayers: 1,
    maxPlayers: 1,
    features: ['1 Player', '18 Hole Game', EXTRA_TIME],
    sortOrder: 1,
  },
  {
    slug: 'room-2',
    name: 'Simulator Room #2',
    hourlyRate: 65,
    minPlayers: 4,
    maxPlayers: 6,
    features: ['4-6 Players', '18 Hole Game', EXTRA_TIME],
    sortOrder: 2,
  },
  {
    slug: 'room-3',
    name: 'Simulator Room #3',
    hourlyRate: 85,
    minPlayers: 7,
    maxPlayers: 10,
    features: ['7-10 Players', '18 Hole Game', EXTRA_TIME],
    sortOrder: 3,
  },
];

async function main() {
  for (const room of ROOMS) {
    const saved = await prisma.room.upsert({
      where: { slug: room.slug },
      update: { ...room, isActive: true },
      create: { ...room, isActive: true },
    });
    console.log(`✓ ${saved.name} — $${saved.hourlyRate}/hr (${saved.slug})`);
  }
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
