import { Controller, Get } from '@nestjs/common';
import { ServiceDiscoveryService } from '../services/service-discovery.service';
import { ProxyService } from '../services/proxy.service';

@Controller('health')
export class HealthController {
  constructor(
    private readonly serviceDiscovery: ServiceDiscoveryService,
    private readonly proxyService: ProxyService,
  ) {}

  @Get()
  async getHealth() {
    const serviceHealth = await this.proxyService.checkServiceHealth();
    const allServices = await this.serviceDiscovery.getAllServices();
    
    const overallHealth = Object.values(serviceHealth).every(status => status);

    return {
      status: overallHealth ? 'healthy' : 'degraded',
      timestamp: new Date().toISOString(),
      version: process.env.SERVICE_VERSION || '1.0.0',
      services: serviceHealth,
      serviceCount: allServices.length,
      healthyServices: allServices.filter(s => s.status === 'healthy').length,
      uptime: process.uptime(),
      memory: process.memoryUsage(),
    };
  }

  @Get('services')
  async getServicesHealth() {
    const services = await this.serviceDiscovery.getAllServices();
    const serviceHealth = await this.proxyService.checkServiceHealth();

    return {
      timestamp: new Date().toISOString(),
      services: services.map(service => ({
        name: service.name,
        version: service.version,
        host: service.host,
        port: service.port,
        status: service.status,
        lastHealthCheck: service.lastHealthCheck,
        isHealthy: serviceHealth[service.name] || false,
        metadata: service.metadata,
      })),
      summary: {
        total: services.length,
        healthy: services.filter(s => s.status === 'healthy').length,
        unhealthy: services.filter(s => s.status === 'unhealthy').length,
        unknown: services.filter(s => s.status === 'unknown').length,
      },
    };
  }

  @Get('routes')
  async getAvailableRoutes() {
    const routes = this.proxyService.getAvailableRoutes();
    const serviceRoutes = this.proxyService.getServiceRoutes();

    return {
      timestamp: new Date().toISOString(),
      routes: routes.map(route => ({
        path: route,
        service: serviceRoutes[route],
        methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
      })),
      total: routes.length,
    };
  }
}