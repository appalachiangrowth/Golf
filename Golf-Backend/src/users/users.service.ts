import { Injectable } from '@nestjs/common';
import { Membership, Prisma, User } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

type Db = PrismaService | Prisma.TransactionClient;

export interface UpsertUserInput {
  phone: string;
  firstName?: string;
  lastName?: string;
  email?: string | null;
}

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  findByPhone(phone: string, db: Db = this.prisma): Promise<User | null> {
    return db.user.findUnique({ where: { phone } });
  }

  /**
   * Creates the user on first contact, or refreshes name/email when new
   * values are supplied. The phone number is the identity that joins web
   * and WhatsApp activity.
   */
  async upsertByPhone(input: UpsertUserInput, db: Db = this.prisma): Promise<User> {
    const firstName = input.firstName?.trim() || undefined;
    const lastName = input.lastName?.trim();
    let email = input.email?.trim().toLowerCase() || undefined;
    if (email) {
      // emails are unique — never steal one that belongs to another account
      const owner = await db.user.findUnique({ where: { email }, select: { phone: true } });
      if (owner && owner.phone !== input.phone) email = undefined;
    }
    return db.user.upsert({
      where: { phone: input.phone },
      create: {
        phone: input.phone,
        firstName: firstName ?? 'Guest',
        lastName: lastName ?? '',
        email: email ?? null,
      },
      update: {
        ...(firstName ? { firstName, lastName: lastName ?? '' } : {}),
        ...(email ? { email } : {}),
      },
    });
  }

  /** Creates a guest with no phone (e.g. a walk-in who gave only a name). */
  createGuest(input: { firstName: string; lastName?: string; email?: string }, db: Db = this.prisma): Promise<User> {
    return db.user.create({
      data: { firstName: input.firstName, lastName: input.lastName ?? '', email: input.email?.trim().toLowerCase() || null },
    });
  }

  /** An ACTIVE membership whose expiry is still in the future. */
  getActiveMembership(userId: string, db: Db = this.prisma): Promise<Membership | null> {
    return db.membership.findFirst({
      where: { userId, status: 'ACTIVE', expiresAt: { gt: new Date() } },
      orderBy: { expiresAt: 'desc' },
    });
  }
}
