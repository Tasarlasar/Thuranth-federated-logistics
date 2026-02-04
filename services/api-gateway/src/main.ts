import { NestFactory } from '@nestjs/core';
import { Logger, ValidationPipe } from '@nestjs/common';
import helmet from 'helmet';
import compression from 'compression';
import { ApiGatewayModule } from './api-gateway.module';
import { RequestTimingMiddleware } from './middleware/request-timing.middleware';

async function bootstrap() {
  const logger = new Logger('ApiGateway');
  
  try {
    const app = await NestFactory.create(ApiGatewayModule);
    
    // Security middleware
    app.use(helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          scriptSrc: ["'self'"],
          imgSrc: ["'self'", "data:", "https:"],
        },
      },
    }));

    // Compression middleware
    app.use(compression());

    // Request timing and correlation middleware
    app.use(new RequestTimingMiddleware().use.bind(new RequestTimingMiddleware()));

    // Enable CORS for cross-origin requests
    app.enableCors({
      origin: process.env.ALLOWED_ORIGINS?.split(',') || [
        'http://localhost:3000',
        'http://localhost:19006', // Expo web
      ],
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
      allowedHeaders: [
        'Content-Type', 
        'Authorization', 
        'X-Requested-With',
        'x-correlation-id',
        'x-request-id',
        'x-user-id',
        'x-session-id',
      ],
      exposedHeaders: [
        'x-correlation-id',
        'x-request-id',
        'x-served-by',
        'x-response-time',
      ],
    });

    // Global validation pipe
    app.useGlobalPipes(new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }));

    // Set global prefix
    app.setGlobalPrefix('api/v1');

    const port = process.env.PORT || 3001;
    await app.listen(port);
    
    logger.log(`API Gateway is running on port ${port}`);
    logger.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
    logger.log(`Redis URL: ${process.env.REDIS_URL || 'redis://localhost:6379'}`);
  } catch (error) {
    logger.error('Failed to start API Gateway:', error);
    process.exit(1);
  }
}

bootstrap();