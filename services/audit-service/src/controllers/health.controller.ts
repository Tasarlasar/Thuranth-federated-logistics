import { Controller, Get } from '@nestjs/common';

@Controller('health')
export class HealthController {
  @Get()
  getHealth() {
    return {
      status: 'healthy',
      service: 'audit-service',
      version: process.env.SERVICE_VERSION || '1.0.0',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      memory: process.memoryUsage(),
      environment: process.env.NODE_ENV || 'development',
    };
  }

  @Get('detailed')
  getDetailedHealth() {
    return {
      status: 'healthy',
      service: 'audit-service',
      version: process.env.SERVICE_VERSION || '1.0.0',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      memory: process.memoryUsage(),
      environment: process.env.NODE_ENV || 'development',
      configuration: {
        databaseUrl: process.env.DATABASE_URL ? 'configured' : 'not configured',
        logRetentionDays: process.env.LOG_RETENTION_DAYS || '90',
      },
      dependencies: {
        database: 'healthy', // TODO: Add actual database health check
        storage: 'healthy', // TODO: Add actual storage health check
      },
    };
  }
}