import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { timingSafeEqual } from 'crypto';
import { AppConfigService } from '../config/app-config.service';

/** Staff endpoints require the `x-admin-key` header to match ADMIN_API_KEY. */
@Injectable()
export class AdminGuard implements CanActivate {
  constructor(private readonly config: AppConfigService) {}

  canActivate(ctx: ExecutionContext): boolean {
    const expected = this.config.adminApiKey;
    if (!expected) throw new ForbiddenException('Admin API is disabled (set ADMIN_API_KEY to enable it).');
    const given = String(ctx.switchToHttp().getRequest().headers['x-admin-key'] ?? '');
    const a = Buffer.from(given);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !timingSafeEqual(a, b)) throw new UnauthorizedException('Invalid admin key');
    return true;
  }
}
