import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { SettingsService } from '../content/settings.service';
import { fullName } from '../common/phone.util';
import { MembershipWithUser } from '../common/types';
import { PrismaService } from '../prisma/prisma.service';
import { UsersService } from '../users/users.service';
import { NotificationsService } from '../whatsapp/notifications.service';

@Injectable()
export class MembershipsService {
  private readonly logger = new Logger(MembershipsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly users: UsersService,
    private readonly notifications: NotificationsService,
    private readonly settings: SettingsService,
  ) {}

  /**
   * Activates a one-year membership (price from the editable membership settings). If the number already has an
   * active membership it is returned unchanged (no double charge).
   */
  async activate(input: { phone: string; email?: string; firstName: string; lastName: string }) {
    if (!input.phone) throw new BadRequestException('A WhatsApp number is required.');
    if (!input.firstName) throw new BadRequestException('Please add the member name.');
    const user = await this.users.upsertByPhone(input);
    const existing = await this.users.getActiveMembership(user.id);
    if (existing) {
      return { membership: { ...existing, user }, alreadyActive: true };
    }
    const plan = this.settings.get('membership');
    const startsAt = new Date();
    const expiresAt = new Date(startsAt);
    expiresAt.setFullYear(expiresAt.getFullYear() + 1);

    const membership = await this.prisma.membership.create({
      data: { userId: user.id, planName: plan.planName, pricePaid: plan.price, startsAt, expiresAt, status: 'ACTIVE' },
      include: { user: true },
    });
    this.logger.log(`Membership activated for user ${user.id} until ${expiresAt.toISOString().slice(0, 10)}`);
    this.notifications.background(this.notifications.membershipActivated(membership), 'membership welcome');
    return { membership, alreadyActive: false };
  }

  async statusByPhone(phone: string) {
    const user = await this.users.findByPhone(phone);
    if (!user) return { active: false, membership: null };
    const membership = await this.users.getActiveMembership(user.id);
    return { active: !!membership, membership: membership ? this.serialize({ ...membership, user }) : null };
  }

  async cancel(phone: string) {
    const user = await this.users.findByPhone(phone);
    const membership = user ? await this.users.getActiveMembership(user.id) : null;
    if (!user || !membership) throw new NotFoundException('No active membership for this number.');
    const updated = await this.prisma.membership.update({
      where: { id: membership.id },
      data: { status: 'CANCELLED' },
      include: { user: true },
    });
    return this.serialize(updated);
  }

  /** Staff cancellation by membership id. */
  async cancelById(id: string) {
    const m = await this.prisma.membership.findUnique({ where: { id } });
    if (!m) throw new NotFoundException('Membership not found');
    const updated = await this.prisma.membership.update({ where: { id }, data: { status: 'CANCELLED' }, include: { user: true } });
    return this.serialize(updated);
  }

  /** Flags memberships past their expiry date (run by the scheduler). */
  async expireOld(): Promise<number> {
    const { count } = await this.prisma.membership.updateMany({
      where: { status: 'ACTIVE', expiresAt: { lte: new Date() } },
      data: { status: 'EXPIRED' },
    });
    if (count) this.logger.log(`Expired ${count} membership(s)`);
    return count;
  }

  listAll(status?: 'ACTIVE' | 'EXPIRED' | 'CANCELLED') {
    return this.prisma.membership
      .findMany({ where: status ? { status } : {}, include: { user: true }, orderBy: { createdAt: 'desc' }, take: 500 })
      .then((rows) => rows.map((m) => this.serialize(m)));
  }

  serialize(m: MembershipWithUser) {
    return {
      id: m.id,
      planName: m.planName,
      pricePaid: m.pricePaid,
      status: m.status,
      startsAt: m.startsAt,
      expiresAt: m.expiresAt,
      createdAt: m.createdAt,
      memberName: fullName(m.user),
      phone: m.user.phone,
      email: m.user.email,
    };
  }
}
