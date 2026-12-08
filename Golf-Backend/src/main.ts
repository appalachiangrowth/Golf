import { Logger, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { AppConfigService } from './config/app-config.service';

async function bootstrap() {
  // rawBody is needed to verify Meta's X-Hub-Signature-256 on the webhook
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { rawBody: true });
  const config = app.get(AppConfigService);
  const logger = new Logger('Bootstrap');

  if (config.trustProxy) app.set('trust proxy', 1);
  // images uploaded in the Admin Panel are shown on the website (another origin)
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  // Uploaded media is served at /api/uploads/… (same path prefix as the API, so a
  // reverse proxy that forwards /api reaches it) and at /uploads/… for older links.
  for (const prefix of ['/api/uploads/', '/uploads/']) {
    app.useStaticAssets(config.uploadDir, { prefix, maxAge: '30d', index: false, fallthrough: true });
  }
  app.setGlobalPrefix('api');
  app.enableCors({
    origin: (origin, cb) => {
      // allow server-to-server / curl (no Origin) and the configured site(s)
      if (!origin || config.corsOrigins.includes(origin.replace(/\/$/, ''))) return cb(null, true);
      return cb(new Error(`Origin ${origin} not allowed by CORS`), false);
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    maxAge: 600,
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidUnknownValues: false,
      stopAtFirstError: true,
    }),
  );
  app.enableShutdownHooks();

  await app.listen(config.port, '0.0.0.0');
  logger.log(`Salem Golf Zone API listening on http://localhost:${config.port}/api`);
  logger.log(`Uploads: ${config.uploadDir} (served at /api/uploads/)`);
  logger.log(`Business time zone: ${config.timeZone} · CORS: ${config.corsOrigins.join(', ')}`);
  logger.log(`WhatsApp: ${config.whatsappConfigured ? 'configured' : 'DEV MODE — messages are logged, not sent'}`);
}

bootstrap();
