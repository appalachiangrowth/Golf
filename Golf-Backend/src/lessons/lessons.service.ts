import { ForbiddenException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { LessonInquiry, LessonStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../whatsapp/notifications.service';

export interface LessonInquiryInput {
  firstName: string;
  lastName?: string;
  email: string;
  phone?: string;
  packageTitle: string;
  packageId?: string;
  preferredDate?: string;
  preferredTime?: string;
  skillLevel?: string;
  notes?: string;
}

@Injectable()
export class LessonsService {
  private readonly logger = new Logger(LessonsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
  ) {}

  async inquire(input: LessonInquiryInput): Promise<LessonInquiry> {
    const inquiry = await this.prisma.lessonInquiry.create({
      data: {
        firstName: input.firstName,
        lastName: input.lastName ?? '',
        email: input.email.toLowerCase(),
        phone: input.phone ?? null,
        packageTitle: input.packageTitle,
        packageId: input.packageId ?? null,
        preferredDate: input.preferredDate ?? null,
        preferredTime: input.preferredTime ?? null,
        skillLevel: input.skillLevel ?? null,
        notes: input.notes ?? null,
      },
    });
    this.logger.log(`Lesson inquiry ${inquiry.id} · ${inquiry.packageTitle}`);
    if (inquiry.phone) {
      this.notifications.background(this.notifications.lessonReceived(inquiry.phone, inquiry), 'lesson confirmation');
    }
    return inquiry;
  }

  /** Guest cancels their own request (phone or email must match). */
  async cancel(id: string, owner: { phone?: string; email?: string }) {
    const inquiry = await this.prisma.lessonInquiry.findUnique({ where: { id } });
    if (!inquiry) throw new NotFoundException('Lesson request not found');
    const matches =
      (owner.phone && inquiry.phone === owner.phone) || (owner.email && inquiry.email === owner.email.toLowerCase());
    if (!matches) throw new ForbiddenException('This request belongs to someone else.');
    return this.prisma.lessonInquiry.update({ where: { id }, data: { status: 'CANCELLED' } });
  }

  list(status?: LessonStatus) {
    return this.prisma.lessonInquiry.findMany({ where: status ? { status } : {}, orderBy: { createdAt: 'desc' }, take: 500 });
  }

  setStatus(id: string, status: LessonStatus) {
    return this.prisma.lessonInquiry.update({ where: { id }, data: { status } });
  }
}
