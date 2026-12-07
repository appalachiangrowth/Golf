/**
 * Seeds the three Salem Golf Zone simulator rooms, the default website
 * content and the first admin account. Safe to run any number of times:
 * rooms and content sections are only created when missing (edits made in
 * the Admin Panel are never overwritten; blank business phone / address /
 * email are filled with the Salem Golf Zone defaults); the admin is matched by
 * username/email and its password is reset to ADMIN_PASSWORD.
 *
 *   npx prisma db seed
 */
import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { DEFAULT_CONTENT } from '../src/content/content.defaults';

const prisma = new PrismaClient();

const EXTRA_TIME = 'You will be able to add 30 additional minutes when booking your appointment';

const ROOMS = [
  {
    slug: 'room-1',
    name: 'Simulator Room #1',
    hourlyRate: 45,
    minPlayers: 1,
    maxPlayers: 1,
    description: 'A private bay for focused solo practice and full 18-hole rounds.',
    features: ['1 Player', '18 Hole Game', EXTRA_TIME],
    sortOrder: 1,
  },
  {
    slug: 'room-2',
    name: 'Simulator Room #2',
    hourlyRate: 65,
    minPlayers: 4,
    maxPlayers: 6,
    description: 'Room for small groups — friendly competitions, date nights and family rounds.',
    features: ['4-6 Players', '18 Hole Game', EXTRA_TIME],
    sortOrder: 2,
  },
  {
    slug: 'room-3',
    name: 'Simulator Room #3',
    hourlyRate: 85,
    minPlayers: 7,
    maxPlayers: 10,
    description: 'Our largest suite for parties, team events and corporate outings.',
    features: ['7-10 Players', '18 Hole Game', EXTRA_TIME],
    sortOrder: 3,
  },
];

/** Fills the business phone / address / email only where they are still blank — never overwrites Admin Panel edits. */
async function fillBlankContact() {
  const row = await prisma.siteContent.findUnique({ where: { key: 'contact' } });
  if (!row) return;
  const saved = (row.data ?? {}) as Record<string, unknown>;
  const defaults = DEFAULT_CONTENT.contact;
  const blank = (k: string) => typeof saved[k] !== 'string' || !(saved[k] as string).trim();
  const patch: Record<string, string> = {};
  for (const k of ['phone', 'address', 'email'] as const) if (blank(k)) patch[k] = defaults[k];
  if (patch.address && blank('mapUrl')) patch.mapUrl = defaults.mapUrl;
  if (!Object.keys(patch).length) return;
  await prisma.siteContent.update({ where: { key: 'contact' }, data: { data: { ...saved, ...patch } } });
  console.log(`✓ Business contact filled in: ${Object.keys(patch).join(', ')}`);
}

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
      update: {}, // never overwrite changes made in the Admin Panel
      create: { ...room, isActive: true },
    });
    if (!saved.description) {
      await prisma.room.update({ where: { id: saved.id }, data: { description: room.description } });
    }
    console.log(`✓ ${saved.name} — $${saved.hourlyRate}/hr (${saved.slug})`);
  }
  for (const [key, data] of Object.entries(DEFAULT_CONTENT)) {
    await prisma.siteContent.upsert({ where: { key }, update: {}, create: { key, data } });
  }
  console.log(`✓ Website content sections: ${Object.keys(DEFAULT_CONTENT).join(', ')}`);
  await fillBlankContact();
  await seedAdmin();
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
