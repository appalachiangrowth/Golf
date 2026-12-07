import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, Role, User } from '@prisma/client';
import { AuthService } from '../auth/auth.service';
import { AdminCreateUserDto, AdminUpdateUserDto } from '../auth/dto';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AdminUsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auth: AuthService,
  ) {}

  async list(filter: { q?: string; role?: Role }) {
    const q = filter.q?.trim();
    const where: Prisma.UserWhereInput = {
      ...(filter.role ? { role: filter.role } : {}),
      ...(q
        ? {
            OR: [
              { firstName: { contains: q, mode: 'insensitive' } },
              { lastName: { contains: q, mode: 'insensitive' } },
              { email: { contains: q, mode: 'insensitive' } },
              { username: { contains: q, mode: 'insensitive' } },
              { phone: { contains: q.replace(/[^\d+]/g, '') || q } },
            ],
          }
        : {}),
    };
    const users = await this.prisma.user.findMany({
      where,
      orderBy: [{ role: 'desc' }, { createdAt: 'desc' }],
      take: 500,
      include: {
        _count: { select: { bookings: true } },
        memberships: { where: { status: 'ACTIVE', expiresAt: { gt: new Date() } }, take: 1, select: { expiresAt: true } },
      },
    });
    return users.map((u) => ({
      ...this.auth.toPublic(u),
      hasAccount: !!u.passwordHash,
      bookingCount: u._count.bookings,
      memberUntil: u.memberships[0]?.expiresAt ?? null,
      createdAt: u.createdAt,
    }));
  }

  async create(dto: AdminCreateUserDto) {
    const user = await this.auth.createAccount(dto);
    return this.auth.toPublic(user);
  }

  /** Promote / demote, and/or reset the password. */
  async update(id: string, dto: AdminUpdateUserDto, actor: User) {
    if (!dto.role && !dto.password) throw new BadRequestException('Nothing to change.');
    const target = await this.prisma.user.findUnique({ where: { id } });
    if (!target) throw new NotFoundException('User not found');

    if (dto.role === 'USER' && target.role === 'ADMIN') {
      if (target.id === actor.id) throw new BadRequestException('You cannot remove your own admin access.');
      const admins = await this.prisma.user.count({ where: { role: 'ADMIN' } });
      if (admins <= 1) throw new BadRequestException('At least one admin account must remain.');
    }
    if (dto.role === 'ADMIN' && !target.passwordHash && !dto.password) {
      throw new BadRequestException('Set a password so this person can sign in to the Admin Panel.');
    }
    if (dto.role === 'ADMIN' && !target.email && !target.username) {
      throw new BadRequestException('This guest has no email or username to sign in with. Create a new admin account instead.');
    }

    const updated = await this.prisma.user.update({
      where: { id },
      data: {
        ...(dto.role ? { role: dto.role } : {}),
        ...(dto.password ? { passwordHash: await this.auth.hashPassword(dto.password) } : {}),
      },
    });
    return this.auth.toPublic(updated);
  }
}
