import { Controller, Get } from '@nestjs/common';

@Controller('health')
export class HealthController {
  @Get()
  getHealth() {
    return {
      status: 'healthy',
      service: 'notification-service',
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
      service: 'notification-service',
      version: process.env.SERVICE_VERSION || '1.0.0',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      memory: process.memoryUsage(),
      environment: process.env.NODE_ENV || 'development',
      configuration: {
        pushNotifications: process.env.PUSH_NOTIFICATION_KEY ? 'configured' : 'not configured',
        smsGateway: process.env.SMS_GATEWAY_URL ? 'configured' : 'not configured',
        emailService: process.env.EMAIL_SERVICE_URL ? 'configured' : 'not configured',
      },
      dependencies: {
        pushService: 'healthy', // TODO: Add actual push service health check
        smsGateway: 'healthy', // TODO: Add actual SMS gateway health check
        emailService: 'healthy', // TODO: Add actual email service health check
      },
    };
  }
}