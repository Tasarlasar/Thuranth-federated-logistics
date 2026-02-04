import { Injectable, Logger, BadGatewayException } from '@nestjs/common';
import { Request, Response } from 'express';
import { createProxyMiddleware } from 'http-proxy-middleware';
import { ServiceDiscoveryService } from './service-discovery.service';
import axios from 'axios';

@Injectable()
export class ProxyService {
  private readonly logger = new Logger(ProxyService.name);
  private readonly proxies = new Map();

  private readonly serviceRoutes = {
    '/api/v1/decisions': 'decision-engine',
    '/api/v1/trust-scores': 'trust-score-engine',
    '/api/v1/notifications': 'notification-service',
    '/api/v1/audit': 'audit-service',
    '/api/v1/blockchain': 'blockchain-service',
    '/api/v1/config': 'configuration-service',
  };

  constructor(private readonly serviceDiscovery: ServiceDiscoveryService) {}

  async proxyRequest(req: Request, res: Response, serviceName: string): Promise<void> {
    const serviceUrl = await this.serviceDiscovery.getServiceUrl(serviceName);
    
    if (!serviceUrl) {
      // Try to discover the service
      const service = await this.serviceDiscovery.discoverService(serviceName);
      if (!service || service.status !== 'healthy') {
        throw new BadGatewayException(`Service ${serviceName} is not available`);
      }
    }

    const target = serviceUrl || `http://localhost:${this.getDefaultPort(serviceName)}`;
    
    // Create or get cached proxy
    let proxy = this.proxies.get(serviceName);
    if (!proxy) {
      proxy = this.createProxyForService(serviceName, target);
      this.proxies.set(serviceName, proxy);
    }

    return new Promise((resolve, reject) => {
      proxy(req, res, (error: any) => {
        if (error) {
          this.logger.error(`Proxy error for ${serviceName}:`, error);
          reject(new BadGatewayException(`Failed to proxy request to ${serviceName}`));
        } else {
          resolve();
        }
      });
    });
  }

  private createProxyForService(serviceName: string, target: string) {
    return createProxyMiddleware({
      target,
      changeOrigin: true,
      pathRewrite: (path, req) => {
        // Remove the service prefix from the path and keep /api/v1
        const routePattern = Object.keys(this.serviceRoutes).find(route => path.startsWith(route));
        if (routePattern) {
          return path.replace(routePattern, '/api/v1');
        }
        return path;
      },
      onError: (err, req, res) => {
        this.logger.error(`Proxy error for ${serviceName}:`, err.message);
        this.serviceDiscovery.updateServiceMetrics(serviceName, 0, true);
        
        if (!res.headersSent) {
          res.status(502).json({
            success: false,
            error: 'Service temporarily unavailable',
            message: `Failed to connect to ${serviceName}`,
            timestamp: new Date().toISOString(),
          });
        }
      },
      onProxyReq: (proxyReq, req, res) => {
        this.logger.debug(`Proxying ${req.method} ${req.url} to ${serviceName} at ${target}`);
        
        // Add correlation ID for tracing
        const correlationId = req.headers['x-correlation-id'] || this.generateCorrelationId();
        proxyReq.setHeader('x-correlation-id', correlationId);
        proxyReq.setHeader('x-forwarded-by', 'api-gateway');
        
        // Forward user information in headers
        if (req.user) {
          proxyReq.setHeader('X-User-Id', (req.user as any).id);
          proxyReq.setHeader('X-User-Role', (req.user as any).role);
        }
      },
      onProxyRes: (proxyRes, req, res) => {
        const responseTime = Date.now() - (req as any).startTime || 0;
        const isError = proxyRes.statusCode >= 400;
        
        this.serviceDiscovery.updateServiceMetrics(serviceName, responseTime, isError);
        
        // Add response headers
        proxyRes.headers['x-served-by'] = serviceName;
        proxyRes.headers['x-response-time'] = responseTime.toString();
        
        this.logger.debug(
          `Received response from ${serviceName}: ${proxyRes.statusCode} ${proxyRes.statusMessage} (${responseTime}ms)`
        );
      },
      timeout: 30000, // 30 seconds timeout
      proxyTimeout: 30000,
    });
  }

  async forwardRequest(serviceName: string, method: string, path: string, data?: any, headers?: Record<string, string>): Promise<any> {
    const serviceUrl = await this.serviceDiscovery.getServiceUrl(serviceName);
    if (!serviceUrl) {
      throw new BadGatewayException(`Service ${serviceName} is not available`);
    }

    const startTime = Date.now();
    
    try {
      const response = await axios({
        method: method.toLowerCase() as any,
        url: `${serviceUrl}${path}`,
        data,
        headers: {
          'Content-Type': 'application/json',
          'x-correlation-id': this.generateCorrelationId(),
          'x-forwarded-by': 'api-gateway',
          ...headers,
        },
        timeout: 30000,
      });

      const responseTime = Date.now() - startTime;
      this.serviceDiscovery.updateServiceMetrics(serviceName, responseTime, false);

      return response.data;
    } catch (error) {
      const responseTime = Date.now() - startTime;
      this.serviceDiscovery.updateServiceMetrics(serviceName, responseTime, true);
      
      this.logger.error(`Direct request to ${serviceName} failed:`, error);
      throw new BadGatewayException(`Service ${serviceName} request failed`);
    }
  }

  /**
   * Health check for all services using service discovery
   */
  async checkServiceHealth(): Promise<Record<string, boolean>> {
    const services = await this.serviceDiscovery.getAllServices();
    const healthStatus: Record<string, boolean> = {};

    for (const service of services) {
      healthStatus[service.name] = service.status === 'healthy';
    }

    return healthStatus;
  }

  /**
   * Get available service routes
   */
  getAvailableRoutes(): string[] {
    return Object.keys(this.serviceRoutes);
  }

  /**
   * Get service mapping
   */
  getServiceRoutes(): Record<string, string> {
    return { ...this.serviceRoutes };
  }

  private getDefaultPort(serviceName: string): number {
    const portMap = {
      'decision-engine': 3001,
      'trust-score-engine': 3002,
      'notification-service': 3003,
      'audit-service': 3005,
      'blockchain-service': 3006,
      'configuration-service': 3007,
    };
    return portMap[serviceName] || 3000;
  }

  private generateCorrelationId(): string {
    return `gw-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }
}