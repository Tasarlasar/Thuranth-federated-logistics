import { Controller, Get } from '@nestjs/common';

@Controller('health')
export class HealthController {
  @Get()
  getHealth() {
    return {
      status: 'healthy',
      service: 'trust-score-engine',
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
      service: 'trust-score-engine',
      version: process.env.SERVICE_VERSION || '1.0.0',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      memory: process.memoryUsage(),
      environment: process.env.NODE_ENV || 'development',
      configuration: {
        databaseUrl: process.env.DATABASE_URL ? 'configured' : 'not configured',
        blockchainUrl: process.env.BLOCKCHAIN_URL ? 'configured' : 'not configured',
      },
      dependencies: {
        database: 'healthy', // TODO: Add actual database health check
        blockchain: 'healthy', // TODO: Add actual blockchain health check
      },
    };
  }
}