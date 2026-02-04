import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AuditServiceModule } from './audit-service.module';

async function bootstrap() {
  const app = await NestFactory.create(AuditServiceModule);

  // Enable validation
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  }));

  // Enable CORS
  app.enableCors({
    origin: process.env.CORS_ORIGIN || '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-user-id', 'x-session-id', 'x-correlation-id', 'x-request-id'],
  });

  const port = process.env.PORT || 3005;
  await app.listen(port);

  console.log(`Audit Service is running on port ${port}`);
}

bootstrap().catch(error => {
  console.error('Failed to start Audit Service:', error);
  process.exit(1);
});