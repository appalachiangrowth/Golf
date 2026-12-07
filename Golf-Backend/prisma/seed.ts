/**
 * Seeds the three Lucky Shot simulator rooms and the first admin account.
 * Safe to run any number of times — rooms are upserted by slug, the admin
 * by username/email (its password is reset to ADMIN_PASSWORD).
 *
 *   npx prisma db seed
 */
import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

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

async function seedAdmin() {
  const username = process.env.ADMIN_USERNAME?.trim().toLowerCase();
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD ?? '';
  if (!username || !email || !password) {
    console.warn('! ADMIN_USERNAME / ADMIN_EMAIL / ADMIN_PASSWORD not set in .env — skipping admin account');
    return;
  }
  if (password.length < 8) throw new Error('ADMIN_PASSWORD must be at least 8 characters');

  const passwordHash = await bcrypt.hash(password, 12);
  const matches = await prisma.user.findMany({ where: { OR: [{ username }, { email }] } });
  if (matches.length > 1) {
    throw new Error(`ADMIN_USERNAME and ADMIN_EMAIL belong to two different existing users — change one of them in .env`);
  }
  const admin = matches[0]
    ? await prisma.user.update({ where: { id: matches[0].id }, data: { username, email, passwordHash, role: 'ADMIN' } })
    : await prisma.user.create({ data: { firstName: 'Admin', lastName: '', username, email, passwordHash, role: 'ADMIN' } });
  console.log(`✓ Admin account: ${admin.username} <${admin.email}>`);
}

async function main() {
  for (const room of ROOMS) {
    const saved = await prisma.room.upsert({
      where: { slug: room.slug },
      update: { ...room, isActive: true },
      create: { ...room, isActive: true },
    });
    console.log(`✓ ${saved.name} — $${saved.hourlyRate}/hr (${saved.slug})`);
  }
  await seedAdmin();
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
