import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';
import { TrustScoreEngineModule } from './trust-score-engine.module';

async function bootstrap() {
  const logger = new Logger('TrustScoreEngine');
  
  try {
    const app = await NestFactory.create(TrustScoreEngineModule);
    
    // Enable CORS for cross-origin requests
    app.enableCors({
      origin: process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:3000'],
      credentials: true,
    });

    // Set global prefix
    app.setGlobalPrefix('api/v1');

    const port = process.env.PORT || 3002;
    await app.listen(port);
    
    logger.log(`Trust Score Engine Service is running on port ${port}`);
  } catch (error) {
    logger.error('Failed to start Trust Score Engine Service:', error);
    process.exit(1);
  }
}

bootstrap();