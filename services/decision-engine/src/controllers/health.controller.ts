import { Controller, Get } from '@nestjs/common';

@Controller('health')
export class HealthController {
  @Get()
  getHealth() {
    return {
      status: 'healthy',
      service: 'decision-engine',
      version: process.env.SERVICE_VERSION || '1.0.0',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      memory: process.memoryUsage(),
      environment: process.env.NODE_ENV || 'development',
      shadowMode: process.env.SHADOW_MODE === 'true',
    };
  }

  @Get('detailed')
  getDetailedHealth() {
    return {
      status: 'healthy',
      service: 'decision-engine',
      version: process.env.SERVICE_VERSION || '1.0.0',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      memory: process.memoryUsage(),
      environment: process.env.NODE_ENV || 'development',
      configuration: {
        shadowMode: process.env.SHADOW_MODE === 'true',
        databaseUrl: process.env.DATABASE_URL ? 'configured' : 'not configured',
        redisUrl: process.env.REDIS_URL ? 'configured' : 'not configured',
        googleMapsApiKey: process.env.GOOGLE_MAPS_API_KEY ? 'configured' : 'not configured',
      },
      dependencies: {
        database: 'healthy', // TODO: Add actual database health check
        redis: 'healthy', // TODO: Add actual Redis health check
        googleMaps: 'healthy', // TODO: Add actual Google Maps API health check
      },
    };
  }
}