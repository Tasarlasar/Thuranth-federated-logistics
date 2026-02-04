import { Controller, Get, Header } from '@nestjs/common';
import { metricsRegistry } from '@thuranth/shared-utils';

@Controller('metrics')
export class MetricsController {
  @Get()
  @Header('Content-Type', 'text/plain')
  async getMetrics(): Promise<string> {
    return await metricsRegistry.metrics();
  }

  @Get('health')
  getMetricsHealth() {
    return {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      metricsCount: metricsRegistry.getMetricsAsArray().length,
      uptime: process.uptime(),
      service: 'decision-engine',
    };
  }
}