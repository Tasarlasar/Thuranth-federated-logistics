import { NestFactory } from '@nestjs/core';
import { Logger, ValidationPipe } from '@nestjs/common';
import { ConfigurationServiceModule } from './configuration-service.module';

async function bootstrap() {
  const logger = new Logger('ConfigurationServiceBootstrap');
  
  try {
    const app = await NestFactory.create(ConfigurationServiceModule);
    
    // Enable validation pipes
    app.useGlobalPipes(new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }));

    // Enable CORS for development
    app.enableCors({
      origin: process.env.CORS_ORIGIN || '*',
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    });

    // Set global prefix
    app.setGlobalPrefix('api/v1');

    const port = process.env.PORT || 3006;
    await app.listen(port);
    
    logger.log(`Configuration Service is running on port ${port}`);
    logger.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
  } catch (error) {
    logger.error('Failed to start Configuration Service', error);
    process.exit(1);
  }
}

bootstrap();