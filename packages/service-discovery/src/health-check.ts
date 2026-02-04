import axios from 'axios';
import { ServiceInfo, HealthCheckResult } from './types';

export class HealthChecker {
  private timeout: number;
  private retryAttempts: number;

  constructor(timeout = 5000, retryAttempts = 3) {
    this.timeout = timeout;
    this.retryAttempts = retryAttempts;
  }

  async checkHealth(service: ServiceInfo): Promise<HealthCheckResult> {
    const startTime = Date.now();
    const url = `${service.protocol}://${service.host}:${service.port}${service.healthEndpoint}`;

    for (let attempt = 1; attempt <= this.retryAttempts; attempt++) {
      try {
        const response = await axios.get(url, {
          timeout: this.timeout,
          validateStatus: (status) => status < 500, // Accept 4xx as healthy but not 5xx
        });

        const responseTime = Date.now() - startTime;

        if (response.status >= 200 && response.status < 400) {
          return {
            status: 'healthy',
            timestamp: new Date(),
            responseTime,
            details: response.data,
          };
        } else {
          return {
            status: 'unhealthy',
            timestamp: new Date(),
            responseTime,
            error: `HTTP ${response.status}: ${response.statusText}`,
          };
        }
      } catch (error) {
        const responseTime = Date.now() - startTime;
        
        if (attempt === this.retryAttempts) {
          return {
            status: 'unhealthy',
            timestamp: new Date(),
            responseTime,
            error: error instanceof Error ? error.message : 'Unknown error',
          };
        }

        // Wait before retry (exponential backoff)
        await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 1000));
      }
    }

    // This should never be reached, but TypeScript requires it
    return {
      status: 'unhealthy',
      timestamp: new Date(),
      responseTime: Date.now() - startTime,
      error: 'Max retry attempts exceeded',
    };
  }

  async checkMultipleServices(services: ServiceInfo[]): Promise<Map<string, HealthCheckResult>> {
    const results = new Map<string, HealthCheckResult>();
    
    const healthChecks = services.map(async (service) => {
      const result = await this.checkHealth(service);
      results.set(service.name, result);
      return { service: service.name, result };
    });

    await Promise.allSettled(healthChecks);
    return results;
  }
}