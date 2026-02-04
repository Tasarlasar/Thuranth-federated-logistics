import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { ServiceRegistry, ServiceInfo } from '@thuranth/service-discovery';

@Injectable()
export class ServiceDiscoveryService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(ServiceDiscoveryService.name);
  private serviceRegistry: ServiceRegistry;

  constructor() {
    this.serviceRegistry = new ServiceRegistry({
      redisUrl: process.env.REDIS_URL || 'redis://localhost:6379',
      healthCheckInterval: 30000, // 30 seconds
      serviceTimeout: 5000, // 5 seconds
      retryAttempts: 3,
    });
  }

  async onModuleInit() {
    try {
      await this.serviceRegistry.initialize();
      this.logger.log('Service discovery initialized');
      
      // Register API Gateway itself
      await this.registerSelf();
    } catch (error) {
      this.logger.error('Failed to initialize service discovery:', error);
    }
  }

  async onModuleDestroy() {
    try {
      await this.serviceRegistry.unregisterService('api-gateway');
      await this.serviceRegistry.shutdown();
      this.logger.log('Service discovery shut down');
    } catch (error) {
      this.logger.error('Error during service discovery shutdown:', error);
    }
  }

  private async registerSelf() {
    const serviceInfo: ServiceInfo = {
      name: 'api-gateway',
      version: process.env.SERVICE_VERSION || '1.0.0',
      host: process.env.SERVICE_HOST || 'localhost',
      port: parseInt(process.env.PORT || '3001'),
      protocol: 'http',
      healthEndpoint: '/health',
      status: 'healthy',
      lastHealthCheck: new Date(),
      metadata: {
        role: 'gateway',
        description: 'API Gateway for Thuranth Platform',
      },
    };

    await this.serviceRegistry.registerService(serviceInfo);
    this.logger.log(`API Gateway registered as ${serviceInfo.host}:${serviceInfo.port}`);
  }

  async getServiceUrl(serviceName: string): Promise<string | null> {
    try {
      return await this.serviceRegistry.getServiceUrl(serviceName);
    } catch (error) {
      this.logger.error(`Failed to get service URL for ${serviceName}:`, error);
      return null;
    }
  }

  async discoverService(serviceName: string): Promise<ServiceInfo | null> {
    try {
      return await this.serviceRegistry.discoverService(serviceName);
    } catch (error) {
      this.logger.error(`Failed to discover service ${serviceName}:`, error);
      return null;
    }
  }

  async getAllServices(): Promise<ServiceInfo[]> {
    try {
      return await this.serviceRegistry.getAllServices();
    } catch (error) {
      this.logger.error('Failed to get all services:', error);
      return [];
    }
  }

  async getHealthyServices(): Promise<ServiceInfo[]> {
    try {
      return await this.serviceRegistry.getHealthyServices();
    } catch (error) {
      this.logger.error('Failed to get healthy services:', error);
      return [];
    }
  }

  async updateServiceMetrics(serviceName: string, requestTime: number, isError: boolean) {
    try {
      const currentMetrics = await this.serviceRegistry.getServiceMetrics(serviceName);
      
      const newMetrics = {
        requestCount: (currentMetrics?.requestCount || 0) + 1,
        errorCount: (currentMetrics?.errorCount || 0) + (isError ? 1 : 0),
        averageResponseTime: currentMetrics 
          ? (currentMetrics.averageResponseTime + requestTime) / 2 
          : requestTime,
        lastRequestTime: new Date(),
      };

      await this.serviceRegistry.updateServiceMetrics(serviceName, newMetrics);
    } catch (error) {
      this.logger.error(`Failed to update metrics for ${serviceName}:`, error);
    }
  }
}