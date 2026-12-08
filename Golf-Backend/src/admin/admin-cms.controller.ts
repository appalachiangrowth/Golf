import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Get,
  HttpCode,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  UploadedFile,
  InternalServerErrorException,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { User } from '@prisma/client';
import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsBoolean, IsInt, IsOptional, IsString, Matches, Max, MaxLength, Min, MinLength, ValidateIf } from 'class-validator';
import { randomBytes } from 'crypto';
import { mkdirSync, writeFileSync } from 'fs';
import { extname, join } from 'path';
import { AdminAuthGuard, CurrentUser } from '../auth/auth.guards';
import { MAX_DURATION_HOURS, MIN_DURATION_HOURS } from '../common/business.constants';
import { maskPhone } from '../common/phone.util';
import { IsWhatsappPhone, Trim } from '../common/validators';
import { AppConfigService } from '../config/app-config.service';
import { CONTENT_KEYS, ContentKey, DEFAULT_CONTENT } from '../content/content.defaults';
import { SettingsService } from '../content/settings.service';
import { PrismaService } from '../prisma/prisma.service';
import { RoomsService } from '../rooms/rooms.service';
import { WhatsappService } from '../whatsapp/whatsapp.service';

const URL_PATTERN = /^(https?:\/\/|\/)[^\s]*$/i;

class RoomInputDto {
  @IsOptional()
  @Trim()
  @IsString()
  @MinLength(2, { message: 'Room name is required' })
  @MaxLength(60)
  name?: string;

  /** Only used when creating; lowercase letters, numbers and dashes */
  @IsOptional()
  @Trim()
  @Matches(/^[a-z0-9-]{2,40}$/, { message: 'Slug may only use lowercase letters, numbers and dashes' })
  slug?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @IsOptional()
  @ValidateIf((_, v) => v !== null && v !== '')
  @Matches(URL_PATTERN, { message: 'Image must be a link starting with https:// or an uploaded image' })
  @MaxLength(500)
  imageUrl?: string | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Standard rate must be a whole number' })
  @Min(0)
  @Max(10_000)
  hourlyRate?: number;

  /** null = no separate peak price */
  @IsOptional()
  @ValidateIf((_, v) => v !== null)
  @Type(() => Number)
  @IsInt({ message: 'Peak rate must be a whole number' })
  @Min(0)
  @Max(10_000)
  peakRate?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  minPlayers?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  maxPlayers?: number;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(12)
  @IsString({ each: true })
  @MaxLength(120, { each: true })
  features?: string[];

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(MIN_DURATION_HOURS)
  @Max(MAX_DURATION_HOURS)
  minDurationHours?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(MIN_DURATION_HOURS)
  @Max(MAX_DURATION_HOURS)
  maxDurationHours?: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(1000)
  sortOrder?: number;
}

class TestMessageDto {
  @IsWhatsappPhone()
  phone: string;
}

const IMAGE_TYPES: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/avif': '.avif',
};
const VIDEO_TYPES: Record<string, string> = { 'video/mp4': '.mp4', 'video/webm': '.webm' };
const MAX_IMAGE = 8 * 1024 * 1024;
const MAX_VIDEO = 60 * 1024 * 1024;

function assertKey(key: string): ContentKey {
  if (!(CONTENT_KEYS as string[]).includes(key)) throw new NotFoundException(`Unknown content section "${key}"`);
  return key as ContentKey;
}

/**
 * Admin Panel — website content (CMS), simulator rooms & pricing, media
 * uploads, WhatsApp settings. Every route requires an ADMIN JWT.
 */
@UseGuards(AdminAuthGuard)
@Controller('admin')
export class AdminCmsController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly settings: SettingsService,
    private readonly rooms: RoomsService,
    private readonly config: AppConfigService,
    private readonly wa: WhatsappService,
  ) {}

  /* ---------------- Website content ---------------- */

  /** GET /api/admin/content — every section, when it was last saved, and the defaults */
  @Get('content')
  content() {
    return { content: this.settings.all(), updatedAt: this.settings.lastUpdated(), defaults: DEFAULT_CONTENT };
  }

  /** PUT /api/admin/content/:key — save one section (validated) */
  @Put('content/:key')
  async save(@Param('key') key: string, @Body() body: unknown, @CurrentUser() user: User) {
    const k = assertKey(key);
    const data = await this.settings.update(k, body, user.username ?? user.email ?? user.id);
    return { key: k, data, updatedAt: this.settings.lastUpdated()[k] };
  }

  /** POST /api/admin/content/:key/reset — restore a section to its defaults */
  @Post('content/:key/reset')
  @HttpCode(200)
  async reset(@Param('key') key: string) {
    const k = assertKey(key);
    return { key: k, data: await this.settings.reset(k) };
  }

  /* ---------------- Simulator rooms & pricing ---------------- */

  /** GET /api/admin/rooms — all rooms, including disabled ones */
  @Get('rooms')
  async listRooms() {
    const rooms = await this.prisma.room.findMany({
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      include: { _count: { select: { bookings: { where: { status: 'CONFIRMED' } } } } },
    });
    return rooms.map((r) => ({ ...this.rooms.serialize(r), confirmedBookings: r._count.bookings }));
  }

  /** POST /api/admin/rooms — add a simulator room */
  @Post('rooms')
  async createRoom(@Body() dto: RoomInputDto) {
    if (!dto.name) throw new BadRequestException('Room name is required');
    if (dto.hourlyRate === undefined) throw new BadRequestException('Standard hourly rate is required');
    const data = await this.roomData(dto);
    let slug = dto.slug ?? (dto.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'room');
    if (await this.prisma.room.findUnique({ where: { slug } })) {
      if (dto.slug) throw new ConflictException('That slug is already used by another room');
      slug = `${slug}-${randomBytes(2).toString('hex')}`;
    }
    const last = await this.prisma.room.aggregate({ _max: { sortOrder: true } });
    const room = await this.prisma.room.create({
      data: {
        ...data,
        name: dto.name,
        slug,
        hourlyRate: dto.hourlyRate,
        features: data.features ?? [],
        sortOrder: data.sortOrder ?? (last._max.sortOrder ?? 0) + 1,
      },
    });
    return this.rooms.serialize(room);
  }

  /** PATCH /api/admin/rooms/:id — edit any room field (or enable/disable with { isActive }) */
  @Patch('rooms/:id')
  @HttpCode(200)
  async updateRoom(@Param('id', new ParseUUIDPipe()) id: string, @Body() dto: RoomInputDto) {
    const existing = await this.prisma.room.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Room not found');
    const data = await this.roomData(dto, existing);
    if (dto.slug && dto.slug !== existing.slug) {
      const taken = await this.prisma.room.findUnique({ where: { slug: dto.slug } });
      if (taken) throw new ConflictException('That slug is already used by another room');
      data.slug = dto.slug;
    }
    const room = await this.prisma.room.update({ where: { id }, data });
    return this.rooms.serialize(room);
  }

  private async roomData(dto: RoomInputDto, existing?: { minPlayers: number; maxPlayers: number; minDurationHours: number; maxDurationHours: number }) {
    const minPlayers = dto.minPlayers ?? existing?.minPlayers ?? 1;
    const maxPlayers = dto.maxPlayers ?? existing?.maxPlayers ?? minPlayers;
    if (maxPlayers < minPlayers) throw new BadRequestException('Max players must be at least the min players');
    const minD = dto.minDurationHours ?? existing?.minDurationHours ?? 1;
    const maxD = dto.maxDurationHours ?? existing?.maxDurationHours ?? 3;
    if (maxD < minD) throw new BadRequestException('Maximum booking length must be at least the minimum');
    const data: {
      name?: string;
      slug?: string;
      description?: string;
      imageUrl?: string | null;
      hourlyRate?: number;
      peakRate?: number | null;
      minPlayers?: number;
      maxPlayers?: number;
      features?: string[];
      minDurationHours?: number;
      maxDurationHours?: number;
      isActive?: boolean;
      sortOrder?: number;
    } = {};
    if (dto.name !== undefined) data.name = dto.name;
    if (dto.description !== undefined) data.description = dto.description.trim();
    if (dto.imageUrl !== undefined) data.imageUrl = dto.imageUrl ? dto.imageUrl.trim() : null;
    if (dto.hourlyRate !== undefined) data.hourlyRate = dto.hourlyRate;
    if (dto.peakRate !== undefined) data.peakRate = dto.peakRate;
    if (dto.minPlayers !== undefined) data.minPlayers = dto.minPlayers;
    if (dto.maxPlayers !== undefined) data.maxPlayers = dto.maxPlayers;
    if (dto.features !== undefined) data.features = dto.features.map((f) => f.trim()).filter(Boolean);
    if (dto.minDurationHours !== undefined) data.minDurationHours = dto.minDurationHours;
    if (dto.maxDurationHours !== undefined) data.maxDurationHours = dto.maxDurationHours;
    if (dto.isActive !== undefined) data.isActive = dto.isActive;
    if (dto.sortOrder !== undefined) data.sortOrder = dto.sortOrder;
    return data;
  }

  /* ---------------- Media uploads ---------------- */

  /** POST /api/admin/uploads — multipart "file": JPG/PNG/WebP/GIF/AVIF ≤ 8 MB or MP4/WebM ≤ 60 MB */
  @Post('uploads')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_VIDEO } }))
  upload(@UploadedFile() file?: Express.Multer.File) {
    if (!file) throw new BadRequestException('Choose a file to upload');
    const ext = IMAGE_TYPES[file.mimetype] ?? VIDEO_TYPES[file.mimetype];
    if (!ext) throw new BadRequestException(`“${file.originalname}” isn’t supported — upload a JPG, PNG, WebP, GIF or AVIF image (iPhone HEIC photos: export as JPG first)`);
    if (IMAGE_TYPES[file.mimetype] && file.size > MAX_IMAGE) {
      throw new BadRequestException(`“${file.originalname}” is ${(file.size / 1048576).toFixed(1)} MB — images must be 8 MB or smaller`);
    }
    const dir = this.config.uploadDir;
    mkdirSync(dir, { recursive: true });
    const base = (file.originalname.replace(extname(file.originalname), '').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40) || 'media').replace(/^-|-$/g, '');
    const name = `${Date.now().toString(36)}-${randomBytes(4).toString('hex')}-${base}${ext}`;
    try {
      writeFileSync(join(dir, name), file.buffer);
    } catch (err) {
      throw new InternalServerErrorException(`The server couldn’t save the file (${(err as NodeJS.ErrnoException).code ?? 'write error'}). Check that ${dir} exists and is writable.`);
    }
    return { url: `/uploads/${name}`, type: VIDEO_TYPES[file.mimetype] ? 'video' : 'image', size: file.size };
  }

  /* ---------------- WhatsApp & settings ---------------- */

  /** GET /api/admin/system — WhatsApp connection status & environment info (read-only) */
  @Get('system')
  system() {
    const t = (k: Parameters<AppConfigService['template']>[0]) => this.config.template(k) || null;
    const id = this.config.whatsappPhoneNumberId;
    return {
      whatsapp: {
        configured: this.config.whatsappConfigured,
        phoneNumberId: id ? `${id.slice(0, 3)}•••${id.slice(-3)}` : null,
        apiVersion: this.config.whatsappApiVersion,
        verifyTokenSet: !!this.config.whatsappVerifyToken,
        signatureCheck: !!this.config.whatsappAppSecret,
        webhookPath: '/api/webhooks/whatsapp',
        templates: {
          bookingConfirmed: t('BOOKING_CONFIRMED'),
          bookingCancelled: t('BOOKING_CANCELLED'),
          bookingReminder: t('BOOKING_REMINDER'),
          membershipActivated: t('MEMBERSHIP_ACTIVATED'),
          lessonReceived: t('LESSON_RECEIVED'),
        },
      },
      timeZone: this.config.timeZone,
      maxAdvanceDays: this.config.maxAdvanceDays,
      frontendUrl: this.config.frontendUrl,
    };
  }

  /** POST /api/admin/whatsapp/test  { phone } — send a test message */
  @Post('whatsapp/test')
  @HttpCode(200)
  async testMessage(@Body() dto: TestMessageDto) {
    if (!this.wa.isConfigured) throw new BadRequestException('WhatsApp is not configured yet — add WHATSAPP_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID to the API .env');
    const ok = await this.wa.sendText(dto.phone, `✅ Test message from ${this.settings.brandName}. Your WhatsApp connection is working.`);
    if (!ok) {
      throw new BadRequestException(
        `WhatsApp rejected the message to ${maskPhone(dto.phone)}. If this number hasn't messaged you in the last 24 hours, send "Hi" to your business number first (or use an approved template).`,
      );
    }
    return { sent: true };
  }
}
