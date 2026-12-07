import { Type } from 'class-transformer';
import { IsBoolean, IsEmail, IsInt, IsOptional, IsString, Matches, Max, MaxLength, Min, MinLength } from 'class-validator';
import { MAX_DURATION_HOURS, MIN_DURATION_HOURS } from '../common/business.constants';
import { DATE_KEY_PATTERN, IsWhatsappPhone, Trim } from '../common/validators';

export class AvailabilityQueryDto {
  @IsString()
  @MinLength(1)
  roomId: string;

  @Matches(DATE_KEY_PATTERN, { message: 'date must be YYYY-MM-DD' })
  date: string;
}

export class QuoteDto {
  @IsString()
  roomId: string;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(23)
  startHour: number;

  @Type(() => Number)
  @IsInt()
  @Min(MIN_DURATION_HOURS)
  @Max(MAX_DURATION_HOURS, { message: `durationHours must be ${MIN_DURATION_HOURS}–${MAX_DURATION_HOURS}` })
  durationHours: number;

  @IsOptional()
  @IsBoolean()
  clubRental?: boolean;

  /** When given, member pricing is applied if this number has an active membership. */
  @IsOptional()
  @IsWhatsappPhone()
  phone?: string;
}

export class CreateBookingDto {
  /** Room UUID, slug (room-1) or website id (bay-1) */
  @IsString()
  roomId: string;

  @Matches(DATE_KEY_PATTERN, { message: 'date must be YYYY-MM-DD' })
  date: string;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(23)
  startHour: number;

  @Type(() => Number)
  @IsInt()
  @Min(MIN_DURATION_HOURS)
  @Max(MAX_DURATION_HOURS, { message: `durationHours must be ${MIN_DURATION_HOURS}–${MAX_DURATION_HOURS}` })
  durationHours: number;

  @IsOptional()
  @IsBoolean()
  clubRental?: boolean;

  @IsWhatsappPhone()
  phone: string;

  /** Full name — or send firstName / lastName */
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(120)
  name?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(60)
  firstName?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(60)
  lastName?: string;

  @IsOptional()
  @Trim()
  @IsEmail({}, { message: 'Please enter a valid email' })
  email?: string;
}

export class ByPhoneQueryDto {
  @IsWhatsappPhone()
  phone: string;
}

export class CancelBookingDto {
  /** Must match the phone the booking was made with. */
  @IsWhatsappPhone()
  phone: string;
}
