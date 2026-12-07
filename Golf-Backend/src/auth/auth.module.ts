import { Global, Logger, Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { randomBytes } from 'crypto';
import { AppConfigService } from '../config/app-config.service';
import { AuthController } from './auth.controller';
import { AdminAuthGuard, JwtAuthGuard } from './auth.guards';
import { AuthService } from './auth.service';

@Global()
@Module({
  imports: [
    JwtModule.registerAsync({
      inject: [AppConfigService],
      useFactory: (config: AppConfigService) => {
        let secret = config.jwtSecret;
        if (!secret) {
          if (config.isProduction) throw new Error('JWT_SECRET must be set in production');
          secret = randomBytes(32).toString('hex');
          new Logger('AuthModule').warn('JWT_SECRET is not set — using a temporary secret (everyone is signed out on restart).');
        }
        return { secret, signOptions: { expiresIn: config.jwtExpiresIn as `${number}d` } };
      },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtAuthGuard, AdminAuthGuard],
  exports: [AuthService, JwtAuthGuard, AdminAuthGuard],
})
export class AuthModule {}
