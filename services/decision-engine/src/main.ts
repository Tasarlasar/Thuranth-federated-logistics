import { NestFactory } from '@nestjs/core';
import { Logger, ValidationPipe } from '@nestjs/common';
import { DecisionEngineModule } from './decision-engine.module';

async function bootstrap() {
  const logger = new Logger('DecisionEngineBootstrap');
  
  try {
    const app = await NestFactory.create(DecisionEngineModule);
    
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

    const port = process.env.PORT || 3001;
    await app.listen(port);
    
    logger.log(`Decision Engine Service is running on port ${port}`);
    logger.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
    logger.log(`Shadow Mode: ${process.env.SHADOW_MODE || 'false'}`);
  } catch (error) {
    logger.error('Failed to start Decision Engine Service', error);
    process.exit(1);
  }
}

bootstrap();