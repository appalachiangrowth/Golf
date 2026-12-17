import { Body, Controller, Get, Header, HttpCode, Patch, Post, Put, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { User } from '@prisma/client';
import { AdminAuthGuard, CurrentUser } from '../auth/auth.guards';
import { PaymentEnabledDto, PaymentSettingsDto } from './dto';
import { PaymentSettingsService } from './payment-settings.service';

/** Admin → Payments. Requires an ADMIN JWT; responses carry flags and masked previews, never secrets. */
@UseGuards(AdminAuthGuard)
@Throttle({ default: { limit: 30, ttl: 60_000 } })
@Controller('admin/payment-settings')
export class AdminPaymentsController {
  constructor(private readonly settings: PaymentSettingsService) {}

  /** GET /api/admin/payment-settings */
  @Get()
  @Header('Cache-Control', 'no-store')
  get() {
    return this.settings.adminView();
  }

  /** PUT /api/admin/payment-settings — blank or masked secrets keep the saved value */
  @Put()
  @Header('Cache-Control', 'no-store')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  save(@Body() dto: PaymentSettingsDto, @CurrentUser() user: User) {
    return this.settings.save(dto, user);
  }

  /** PATCH /api/admin/payment-settings/enabled { provider, isEnabled } */
  @Patch('enabled')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  setEnabled(@Body() dto: PaymentEnabledDto, @CurrentUser() user: User) {
    return this.settings.setEnabled(dto.provider, dto.isEnabled, user);
  }

  /** POST /api/admin/payment-settings/test — checks unsaved keys, or the saved ones when left blank */
  @Post('test')
  @HttpCode(200)
  @Throttle({ default: { limit: 6, ttl: 60_000 } })
  test(@Body() dto: PaymentSettingsDto, @CurrentUser() user: User) {
    return this.settings.test(dto, user);
  }
}
