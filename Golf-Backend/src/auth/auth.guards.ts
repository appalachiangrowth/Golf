import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException, createParamDecorator } from '@nestjs/common';
import { User } from '@prisma/client';
import { AuthService } from './auth.service';

type AuthedRequest = { headers: Record<string, string | undefined>; user?: User };

function bearer(req: AuthedRequest): string | null {
  const h = req.headers['authorization'];
  return h && h.startsWith('Bearer ') ? h.slice(7).trim() : null;
}

/** Requires a valid JWT; attaches the current user to `req.user`. */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly auth: AuthService) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest<AuthedRequest>();
    const token = bearer(req);
    if (!token) throw new UnauthorizedException('Please sign in.');
    req.user = await this.auth.userFromToken(token);
    return true;
  }
}

/**
 * Requires a valid JWT AND role ADMIN. The role is read from the database on
 * every request, so demoting an admin takes effect immediately.
 */
@Injectable()
export class AdminAuthGuard extends JwtAuthGuard {
  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    await super.canActivate(ctx);
    const user = ctx.switchToHttp().getRequest<AuthedRequest>().user;
    if (user?.role !== 'ADMIN') throw new ForbiddenException('Admin access only.');
    return true;
  }
}

/** The signed-in user (use with JwtAuthGuard / AdminAuthGuard). */
export const CurrentUser = createParamDecorator((_: unknown, ctx: ExecutionContext): User => {
  return ctx.switchToHttp().getRequest<AuthedRequest>().user as User;
});
