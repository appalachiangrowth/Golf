import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';
import { AppConfigService } from '../config/app-config.service';
import { PrismaService } from '../prisma/prisma.service';

@SkipThrottle()
@Controller('health')
export class HealthController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: AppConfigService,
  ) {}

  /** GET /api/health — for uptime monitors and PM2 / load balancer checks */
  @Get()
  async check() {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
    } catch {
      throw new ServiceUnavailableException({ ok: false, database: 'down' });
    }
    return {
      ok: true,
      database: 'up',
      whatsapp: this.config.whatsappConfigured ? 'configured' : 'dev-mode (not configured)',
      timeZone: this.config.timeZone,
      time: new Date().toISOString(),
    };
  }
}
