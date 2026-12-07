import { Body, Controller, Get, HttpCode, Patch, Post, Query } from '@nestjs/common';
import { IsEmail, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { splitName } from '../common/phone.util';
import { IsWhatsappPhone, Trim } from '../common/validators';
import { MembershipsService } from './memberships.service';

export class ActivateMembershipDto {
  @IsWhatsappPhone()
  phone: string;

  @Trim()
  @IsEmail({}, { message: 'Please enter a valid email' })
  email: string;

  /** Full name — or send firstName / lastName */
  @IsOptional()
  @Trim()
  @IsString()
  @MinLength(2, { message: 'Please add the member name' })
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
}

export class PhoneDto {
  @IsWhatsappPhone()
  phone: string;
}

@Controller('memberships')
export class MembershipsController {
  constructor(private readonly memberships: MembershipsService) {}

  /** POST /api/memberships/activate — 1-year $500 membership */
  @Post('activate')
  async activate(@Body() dto: ActivateMembershipDto) {
    const names = dto.firstName ? { firstName: dto.firstName, lastName: dto.lastName ?? '' } : splitName(dto.name ?? '');
    const { membership, alreadyActive } = await this.memberships.activate({ phone: dto.phone, email: dto.email, ...names });
    return { membership: this.memberships.serialize(membership), alreadyActive };
  }

  /** GET /api/memberships/status?phone=… */
  @Get('status')
  status(@Query() q: PhoneDto) {
    return this.memberships.statusByPhone(q.phone);
  }

  /** PATCH /api/memberships/cancel  { phone } */
  @Patch('cancel')
  @HttpCode(200)
  cancel(@Body() dto: PhoneDto) {
    return this.memberships.cancel(dto.phone);
  }
}
