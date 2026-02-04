export interface ServiceInfo {
  name: string;
  version: string;
  host: string;
  port: number;
  protocol: 'http' | 'https';
  healthEndpoint: string;
  status: 'healthy' | 'unhealthy' | 'unknown';
  lastHealthCheck: Date;
  metadata?: Record<string, any>;
}

export interface ServiceRegistryConfig {
  redisUrl: string;
  healthCheckInterval: number;
  serviceTimeout: number;
  retryAttempts: number;
}

export interface HealthCheckResult {
  status: 'healthy' | 'unhealthy';
  timestamp: Date;
  responseTime: number;
  details?: Record<string, any>;
  error?: string;
}

export interface ServiceEndpoint {
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  path: string;
  description?: string;
}

export interface ServiceMetrics {
  requestCount: number;
  errorCount: number;
  averageResponseTime: number;
  lastRequestTime: Date;
}