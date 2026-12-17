import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AdminModule } from './admin/admin.module';
import { AuthModule } from './auth/auth.module';
import { ContentModule } from './content/content.module';
import { BookingsModule } from './bookings/bookings.module';
import { InvalidJsonFilter } from './common/invalid-json.filter';
import { AppConfigModule } from './config/config.module';
import { HealthController } from './health/health.controller';
import { LessonsModule } from './lessons/lessons.module';
import { MembershipsModule } from './memberships/memberships.module';
import { PricingModule } from './pricing/pricing.module';
import { PrismaModule } from './prisma/prisma.module';
import { RoomsModule } from './rooms/rooms.module';
import { UsersModule } from './users/users.module';
import { WhatsappCoreModule } from './whatsapp/whatsapp-core.module';
import { WhatsappModule } from './whatsapp/whatsapp.module';

@Module({
  imports: [
    AppConfigModule,
    ScheduleModule.forRoot(),
    // 120 requests / minute / IP on public endpoints (webhook + health are exempt)
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 120 }]),
    PrismaModule,
    ContentModule,
    PricingModule,
    UsersModule,
    AuthModule,
    RoomsModule,
    WhatsappCoreModule,
    BookingsModule,
    MembershipsModule,
    LessonsModule,
    WhatsappModule,
    AdminModule,
  ],
  controllers: [HealthController],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_FILTER, useClass: InvalidJsonFilter },
  ],
})
export class AppModule {}
