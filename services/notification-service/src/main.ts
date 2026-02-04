import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';
import { NotificationServiceModule } from './notification-service.module';

async function bootstrap() {
  const logger = new Logger('NotificationService');
  
  try {
    const app = await NestFactory.create(NotificationServiceModule);
    
    // Enable CORS for cross-origin requests
    app.enableCors({
      origin: process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:3000'],
      credentials: true,
    });

    // Set global prefix
    app.setGlobalPrefix('api/v1');

    const port = process.env.PORT || 3003;
    await app.listen(port);
    
    logger.log(`Notification Service is running on port ${port}`);
  } catch (error) {
    logger.error('Failed to start Notification Service:', error);
    process.exit(1);
  }
}

bootstrap();