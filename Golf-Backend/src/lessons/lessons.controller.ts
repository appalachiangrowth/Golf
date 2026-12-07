import { Body, Controller, HttpCode, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { IsEmail, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';
import { DATE_KEY_PATTERN, IsWhatsappPhone, Trim } from '../common/validators';
import { LessonsService } from './lessons.service';

export class LessonInquiryDto {
  @Trim()
  @IsString()
  @MinLength(1, { message: 'Please add your first name.' })
  @MaxLength(60)
  firstName: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(60)
  lastName?: string;

  @Trim()
  @IsEmail({}, { message: 'Please add a valid email.' })
  email: string;

  @IsOptional()
  @IsWhatsappPhone()
  phone?: string;

  @Trim()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  packageTitle: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(60)
  packageId?: string;

  @IsOptional()
  @Matches(DATE_KEY_PATTERN, { message: 'preferredDate must be YYYY-MM-DD' })
  preferredDate?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(20)
  preferredTime?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(40)
  skillLevel?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(2000)
  notes?: string;
}

export class CancelLessonDto {
  @IsOptional()
  @IsWhatsappPhone()
  phone?: string;

  @IsOptional()
  @Trim()
  @IsEmail()
  email?: string;
}

@Controller('lessons')
export class LessonsController {
  constructor(private readonly lessons: LessonsService) {}

  /** POST /api/lessons/inquire */
  @Post('inquire')
  inquire(@Body() dto: LessonInquiryDto) {
    return this.lessons.inquire(dto);
  }

  /** PATCH /api/lessons/:id/cancel  { phone | email } */
  @Patch(':id/cancel')
  @HttpCode(200)
  cancel(@Param('id', new ParseUUIDPipe()) id: string, @Body() dto: CancelLessonDto) {
    return this.lessons.cancel(id, dto);
  }
}
