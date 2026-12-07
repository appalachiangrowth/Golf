import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { LessonStatus, MembershipStatus } from '@prisma/client';
import { IsEnum, IsOptional } from 'class-validator';
import { BookingsService } from '../bookings/bookings.service';
import { LessonsService } from '../lessons/lessons.service';
import { MembershipsService } from '../memberships/memberships.service';
import { RemindersService } from '../whatsapp/reminders.service';
import { AdminGuard } from './admin.guard';

class LessonStatusDto {
  @IsEnum(LessonStatus)
  status: LessonStatus;
}

class AdminListQuery {
  @IsOptional()
  date?: string;

  @IsOptional()
  @IsEnum(LessonStatus)
  lessonStatus?: LessonStatus;

  @IsOptional()
  @IsEnum(MembershipStatus)
  membershipStatus?: MembershipStatus;
}

/**
 * Staff API (front desk / back office). Send header `x-admin-key: <ADMIN_API_KEY>`.
 */
@UseGuards(AdminGuard)
@Controller('admin')
export class AdminController {
  constructor(
    private readonly bookings: BookingsService,
    private readonly lessons: LessonsService,
    private readonly memberships: MembershipsService,
    private readonly reminders: RemindersService,
  ) {}

  /** GET /api/admin/bookings?date=YYYY-MM-DD (defaults to today) */
  @Get('bookings')
  bookingsForDate(@Query() q: AdminListQuery) {
    return this.bookings.listForDate(q.date ?? this.bookings.today());
  }

  /** PATCH /api/admin/bookings/:code/cancel — staff cancellation (no phone check) */
  @Patch('bookings/:code/cancel')
  @HttpCode(200)
  async cancelBooking(@Param('code') code: string) {
    return this.bookings.serialize(await this.bookings.cancel(code, { asAdmin: true }));
  }

  /** GET /api/admin/lessons?lessonStatus=NEW */
  @Get('lessons')
  listLessons(@Query() q: AdminListQuery) {
    return this.lessons.list(q.lessonStatus);
  }

  /** PATCH /api/admin/lessons/:id/status  { status: "CONTACTED" } */
  @Patch('lessons/:id/status')
  @HttpCode(200)
  setLessonStatus(@Param('id', new ParseUUIDPipe()) id: string, @Body() dto: LessonStatusDto) {
    return this.lessons.setStatus(id, dto.status);
  }

  /** GET /api/admin/memberships?membershipStatus=ACTIVE */
  @Get('memberships')
  listMemberships(@Query() q: AdminListQuery) {
    return this.memberships.listAll(q.membershipStatus);
  }

  /** POST /api/admin/reminders/run — trigger the reminder job now */
  @Post('reminders/run')
  @HttpCode(200)
  async runReminders() {
    return { sent: await this.reminders.sendReminders() };
  }
}
