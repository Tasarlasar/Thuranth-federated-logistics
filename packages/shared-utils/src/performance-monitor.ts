import { Injectable } from '@nestjs/common';
import { 
  recordHttpRequest, 
  updateDatabaseConnections, 
  updateSLAViolationRisk,
  updateActiveVehicles,
  updatePendingDecisions 
} from './metrics';

export interface PerformanceThresholds {
  httpResponseTime: number; // milliseconds
  databaseQueryTime: number; // milliseconds
  memoryUsage: number; // percentage
  cpuUsage: number; // percentage
  errorRate: number; // percentage
}

export interface PerformanceMetrics {
  timestamp: Date;
  httpRequests: {
    total: number;
    errors: number;
    avgResponseTime: number;
    p95ResponseTime: number;
  };
  database: {
    activeConnections: number;
    avgQueryTime: number;
    slowQueries: number;
  };
  system: {
    memoryUsage: number;
    cpuUsage: number;
    uptime: number;
  };
  business: {
    activeVehicles: number;
    pendingDecisions: number;
    slaViolationRisk: number;
  };
}

@Injectable()
export class PerformanceMonitor {
  private metrics: PerformanceMetrics[] = [];
  private thresholds: PerformanceThresholds;
  private alertCallbacks: Array<(metric: string, value: number, threshold: number) => void> = [];

  constructor(thresholds: Partial<PerformanceThresholds> = {}) {
    this.thresholds = {
      httpResponseTime: thresholds.httpResponseTime || 5000, // 5 seconds
      databaseQueryTime: thresholds.databaseQueryTime || 1000, // 1 second
      memoryUsage: thresholds.memoryUsage || 80, // 80%
      cpuUsage: thresholds.cpuUsage || 80, // 80%
      errorRate: thresholds.errorRate || 1, // 1%
    };
  }

  // Record HTTP request metrics
  recordHttpRequest(method: string, path: string, statusCode: number, responseTime: number, service: string): void {
    recordHttpRequest(method, path, statusCode, responseTime, service);

    // Check thresholds
    if (responseTime > this.thresholds.httpResponseTime) {
      this.triggerAlert('http_response_time', responseTime, this.thresholds.httpResponseTime);
    }

    if (statusCode >= 500) {
      this.triggerAlert('http_error', statusCode, 500);
    }
  }

  // Record database query performance
  recordDatabaseQuery(queryType: string, duration: number, service: string): void {
    if (duration > this.thresholds.databaseQueryTime) {
      this.triggerAlert('database_query_time', duration, this.thresholds.databaseQueryTime);
      console.warn(`Slow database query detected: ${queryType} took ${duration}ms in ${service}`);
    }
  }

  // Update system metrics
  updateSystemMetrics(service: string): void {
    const memUsage = process.memoryUsage();
    const memoryUsagePercent = (memUsage.heapUsed / memUsage.heapTotal) * 100;
    
    if (memoryUsagePercent > this.thresholds.memoryUsage) {
      this.triggerAlert('memory_usage', memoryUsagePercent, this.thresholds.memoryUsage);
    }

    // Update database connections metric
    // This would typically come from your database pool
    const activeConnections = this.estimateActiveConnections();
    updateDatabaseConnections('postgresql', service, activeConnections);
  }

  // Update business metrics
  updateBusinessMetrics(metrics: {
    activeVehicles?: { region: string; vehicleType: string; count: number }[];
    pendingDecisions?: { priority: string; count: number }[];
    slaViolationRisk?: { vehicleId: string; routeId: string; risk: number }[];
  }): void {
    if (metrics.activeVehicles) {
      metrics.activeVehicles.forEach(({ region, vehicleType, count }) => {
        updateActiveVehicles(region, vehicleType, count);
      });
    }

    if (metrics.pendingDecisions) {
      metrics.pendingDecisions.forEach(({ priority, count }) => {
        updatePendingDecisions(priority, count);
      });
    }

    if (metrics.slaViolationRisk) {
      metrics.slaViolationRisk.forEach(({ vehicleId, routeId, risk }) => {
        updateSLAViolationRisk(vehicleId, routeId, risk);
        
        if (risk > 0.8) {
          this.triggerAlert('sla_violation_risk', risk, 0.8);
        }
      });
    }
  }

  // Collect comprehensive performance snapshot
  collectMetrics(): PerformanceMetrics {
    const memUsage = process.memoryUsage();
    const cpuUsage = process.cpuUsage();
    
    const metrics: PerformanceMetrics = {
      timestamp: new Date(),
      httpRequests: {
        total: this.getHttpRequestCount(),
        errors: this.getHttpErrorCount(),
        avgResponseTime: this.getAvgResponseTime(),
        p95ResponseTime: this.getP95ResponseTime(),
      },
      database: {
        activeConnections: this.estimateActiveConnections(),
        avgQueryTime: this.getAvgQueryTime(),
        slowQueries: this.getSlowQueryCount(),
      },
      system: {
        memoryUsage: (memUsage.heapUsed / memUsage.heapTotal) * 100,
        cpuUsage: (cpuUsage.user + cpuUsage.system) / 1000000, // Convert to milliseconds
        uptime: process.uptime(),
      },
      business: {
        activeVehicles: this.getActiveVehicleCount(),
        pendingDecisions: this.getPendingDecisionCount(),
        slaViolationRisk: this.getMaxSLAViolationRisk(),
      },
    };

    // Store metrics (keep last 100 entries)
    this.metrics.push(metrics);
    if (this.metrics.length > 100) {
      this.metrics.shift();
    }

    return metrics;
  }

  // Get performance trends
  getPerformanceTrends(minutes: number = 60): {
    avgResponseTime: number[];
    errorRate: number[];
    memoryUsage: number[];
    timestamps: Date[];
  } {
    const cutoff = new Date(Date.now() - minutes * 60 * 1000);
    const recentMetrics = this.metrics.filter(m => m.timestamp >= cutoff);

    return {
      avgResponseTime: recentMetrics.map(m => m.httpRequests.avgResponseTime),
      errorRate: recentMetrics.map(m => 
        m.httpRequests.total > 0 ? (m.httpRequests.errors / m.httpRequests.total) * 100 : 0
      ),
      memoryUsage: recentMetrics.map(m => m.system.memoryUsage),
      timestamps: recentMetrics.map(m => m.timestamp),
    };
  }

  // Register alert callback
  onAlert(callback: (metric: string, value: number, threshold: number) => void): void {
    this.alertCallbacks.push(callback);
  }

  // Get current performance status
  getPerformanceStatus(): {
    status: 'healthy' | 'warning' | 'critical';
    issues: string[];
    metrics: PerformanceMetrics;
  } {
    const currentMetrics = this.collectMetrics();
    const issues: string[] = [];
    let status: 'healthy' | 'warning' | 'critical' = 'healthy';

    // Check HTTP performance
    if (currentMetrics.httpRequests.avgResponseTime > this.thresholds.httpResponseTime) {
      issues.push(`High HTTP response time: ${currentMetrics.httpRequests.avgResponseTime}ms`);
      status = 'warning';
    }

    // Check error rate
    const errorRate = currentMetrics.httpRequests.total > 0 
      ? (currentMetrics.httpRequests.errors / currentMetrics.httpRequests.total) * 100 
      : 0;
    if (errorRate > this.thresholds.errorRate) {
      issues.push(`High error rate: ${errorRate.toFixed(2)}%`);
      status = 'critical';
    }

    // Check system resources
    if (currentMetrics.system.memoryUsage > this.thresholds.memoryUsage) {
      issues.push(`High memory usage: ${currentMetrics.system.memoryUsage.toFixed(2)}%`);
      status = status === 'critical' ? 'critical' : 'warning';
    }

    // Check business metrics
    if (currentMetrics.business.slaViolationRisk > 0.8) {
      issues.push(`High SLA violation risk: ${(currentMetrics.business.slaViolationRisk * 100).toFixed(1)}%`);
      status = 'critical';
    }

    return { status, issues, metrics: currentMetrics };
  }

  // Performance optimization recommendations
  getOptimizationRecommendations(): string[] {
    const recommendations: string[] = [];
    const currentMetrics = this.collectMetrics();

    if (currentMetrics.httpRequests.avgResponseTime > 2000) {
      recommendations.push('Consider implementing response caching for frequently accessed endpoints');
      recommendations.push('Review database query performance and add indexes where needed');
    }

    if (currentMetrics.system.memoryUsage > 70) {
      recommendations.push('Consider increasing memory allocation or implementing memory optimization');
      recommendations.push('Review cache sizes and implement LRU eviction policies');
    }

    if (currentMetrics.database.slowQueries > 10) {
      recommendations.push('Optimize slow database queries and add appropriate indexes');
      recommendations.push('Consider implementing query result caching');
    }

    if (currentMetrics.business.pendingDecisions > 50) {
      recommendations.push('Consider scaling decision engine processing capacity');
      recommendations.push('Review decision processing algorithms for optimization opportunities');
    }

    return recommendations;
  }

  private triggerAlert(metric: string, value: number, threshold: number): void {
    this.alertCallbacks.forEach(callback => {
      try {
        callback(metric, value, threshold);
      } catch (error) {
        console.error('Error in performance alert callback:', error);
      }
    });
  }

  // Placeholder methods - these would be implemented based on actual metrics collection
  private getHttpRequestCount(): number { return 0; }
  private getHttpErrorCount(): number { return 0; }
  private getAvgResponseTime(): number { return 0; }
  private getP95ResponseTime(): number { return 0; }
  private estimateActiveConnections(): number { return 5; }
  private getAvgQueryTime(): number { return 0; }
  private getSlowQueryCount(): number { return 0; }
  private getActiveVehicleCount(): number { return 0; }
  private getPendingDecisionCount(): number { return 0; }
  private getMaxSLAViolationRisk(): number { return 0; }
}

export function createPerformanceMonitor(thresholds?: Partial<PerformanceThresholds>): PerformanceMonitor {
  return new PerformanceMonitor(thresholds);
}