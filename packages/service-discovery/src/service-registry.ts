import { createClient, RedisClientType } from 'redis';
import { ServiceInfo, ServiceRegistryConfig, HealthCheckResult, ServiceMetrics } from './types';
import { HealthChecker } from './health-check';
import { defaultServiceRegistryConfig } from './config';

export class ServiceRegistry {
  private redis: RedisClientType;
  private healthChecker: HealthChecker;
  private config: ServiceRegistryConfig;
  private healthCheckInterval?: NodeJS.Timeout;

  constructor(config: Partial<ServiceRegistryConfig> = {}) {
    this.config = { ...defaultServiceRegistryConfig, ...config };
    this.redis = createClient({ url: this.config.redisUrl });
    this.healthChecker = new HealthChecker(this.config.serviceTimeout, this.config.retryAttempts);
  }

  async initialize(): Promise<void> {
    await this.redis.connect();
    this.startHealthChecking();
  }

  async shutdown(): Promise<void> {
    if (this.healthCheckInterval) {
      clearInterval(this.healthCheckInterval);
    }
    await this.redis.quit();
  }

  async registerService(service: ServiceInfo): Promise<void> {
    const key = `service:${service.name}`;
    const serviceData = {
      ...service,
      registeredAt: new Date().toISOString(),
    };

    await this.redis.hSet(key, serviceData);
    await this.redis.sAdd('services:active', service.name);
    
    console.log(`Service registered: ${service.name} at ${service.host}:${service.port}`);
  }

  async unregisterService(serviceName: string): Promise<void> {
    const key = `service:${serviceName}`;
    await this.redis.del(key);
    await this.redis.sRem('services:active', serviceName);
    
    console.log(`Service unregistered: ${serviceName}`);
  }

  async getService(serviceName: string): Promise<ServiceInfo | null> {
    const key = `service:${serviceName}`;
    const serviceData = await this.redis.hGetAll(key);
    
    if (Object.keys(serviceData).length === 0) {
      return null;
    }

    return {
      name: serviceData.name,
      version: serviceData.version,
      host: serviceData.host,
      port: parseInt(serviceData.port),
      protocol: serviceData.protocol as 'http' | 'https',
      healthEndpoint: serviceData.healthEndpoint,
      status: serviceData.status as 'healthy' | 'unhealthy' | 'unknown',
      lastHealthCheck: new Date(serviceData.lastHealthCheck),
      metadata: serviceData.metadata ? JSON.parse(serviceData.metadata) : undefined,
    };
  }

  async getAllServices(): Promise<ServiceInfo[]> {
    const serviceNames = await this.redis.sMembers('services:active');
    const services: ServiceInfo[] = [];

    for (const serviceName of serviceNames) {
      const service = await this.getService(serviceName);
      if (service) {
        services.push(service);
      }
    }

    return services;
  }

  async getHealthyServices(): Promise<ServiceInfo[]> {
    const allServices = await this.getAllServices();
    return allServices.filter(service => service.status === 'healthy');
  }

  async updateServiceHealth(serviceName: string, healthResult: HealthCheckResult): Promise<void> {
    const key = `service:${serviceName}`;
    const updates = {
      status: healthResult.status,
      lastHealthCheck: healthResult.timestamp.toISOString(),
    };

    await this.redis.hSet(key, updates);

    // Store health history
    const historyKey = `health:${serviceName}`;
    const historyEntry = JSON.stringify({
      ...healthResult,
      timestamp: healthResult.timestamp.toISOString(),
    });

    await this.redis.lPush(historyKey, historyEntry);
    await this.redis.lTrim(historyKey, 0, 99); // Keep last 100 health checks
  }

  async getServiceHealthHistory(serviceName: string, limit = 10): Promise<HealthCheckResult[]> {
    const historyKey = `health:${serviceName}`;
    const history = await this.redis.lRange(historyKey, 0, limit - 1);
    
    return history.map(entry => {
      const parsed = JSON.parse(entry);
      return {
        ...parsed,
        timestamp: new Date(parsed.timestamp),
      };
    });
  }

  async updateServiceMetrics(serviceName: string, metrics: Partial<ServiceMetrics>): Promise<void> {
    const key = `metrics:${serviceName}`;
    const updates: Record<string, string> = {};

    if (metrics.requestCount !== undefined) {
      updates.requestCount = metrics.requestCount.toString();
    }
    if (metrics.errorCount !== undefined) {
      updates.errorCount = metrics.errorCount.toString();
    }
    if (metrics.averageResponseTime !== undefined) {
      updates.averageResponseTime = metrics.averageResponseTime.toString();
    }
    if (metrics.lastRequestTime !== undefined) {
      updates.lastRequestTime = metrics.lastRequestTime.toISOString();
    }

    await this.redis.hSet(key, updates);
  }

  async getServiceMetrics(serviceName: string): Promise<ServiceMetrics | null> {
    const key = `metrics:${serviceName}`;
    const metricsData = await this.redis.hGetAll(key);
    
    if (Object.keys(metricsData).length === 0) {
      return null;
    }

    return {
      requestCount: parseInt(metricsData.requestCount || '0'),
      errorCount: parseInt(metricsData.errorCount || '0'),
      averageResponseTime: parseFloat(metricsData.averageResponseTime || '0'),
      lastRequestTime: new Date(metricsData.lastRequestTime || Date.now()),
    };
  }

  private startHealthChecking(): void {
    this.healthCheckInterval = setInterval(async () => {
      try {
        const services = await this.getAllServices();
        const healthResults = await this.healthChecker.checkMultipleServices(services);

        for (const [serviceName, result] of healthResults) {
          await this.updateServiceHealth(serviceName, result);
        }
      } catch (error) {
        console.error('Health check error:', error);
      }
    }, this.config.healthCheckInterval);
  }

  async getServiceUrl(serviceName: string): Promise<string | null> {
    const service = await this.getService(serviceName);
    if (!service || service.status !== 'healthy') {
      return null;
    }
    return `${service.protocol}://${service.host}:${service.port}`;
  }

  async discoverService(serviceName: string): Promise<ServiceInfo | null> {
    // First try to get from registry
    let service = await this.getService(serviceName);
    
    if (!service) {
      // If not found, try to discover from environment or default configuration
      const host = process.env[`${serviceName.toUpperCase().replace('-', '_')}_HOST`] || 'localhost';
      const port = parseInt(process.env[`${serviceName.toUpperCase().replace('-', '_')}_PORT`] || '3000');
      
      service = {
        name: serviceName,
        version: '1.0.0',
        host,
        port,
        protocol: 'http',
        healthEndpoint: '/health',
        status: 'unknown',
        lastHealthCheck: new Date(),
      };

      // Try to register the discovered service
      try {
        const healthResult = await this.healthChecker.checkHealth(service);
        service.status = healthResult.status;
        
        if (healthResult.status === 'healthy') {
          await this.registerService(service);
        }
      } catch (error) {
        console.warn(`Failed to discover service ${serviceName}:`, error);
        return null;
      }
    }

    return service;
  }
}