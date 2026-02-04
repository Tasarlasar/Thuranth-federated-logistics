# Thuranth Platform Performance Monitoring

This directory contains the complete performance monitoring and optimization setup for the Thuranth platform.

## Overview

The monitoring stack includes:
- **Prometheus**: Metrics collection and storage
- **Grafana**: Visualization and dashboards
- **Alertmanager**: Alert routing and notifications
- **Node Exporter**: System metrics
- **PostgreSQL Exporter**: Database metrics
- **Redis Exporter**: Cache metrics

## Quick Start

1. **Start the monitoring stack:**
   ```bash
   cd monitoring
   docker-compose -f docker-compose.monitoring.yml up -d
   ```

2. **Access the dashboards:**
   - Grafana: http://localhost:3000 (admin/thuranth123)
   - Prometheus: http://localhost:9090
   - Alertmanager: http://localhost:9093

3. **View metrics endpoints:**
   - API Gateway: http://localhost:3001/metrics
   - Decision Engine: http://localhost:3002/metrics
   - Other services: http://localhost:300X/metrics

## Performance Optimizations Implemented

### 1. Metrics Collection
- **Prometheus metrics** for all HTTP requests, database operations, and business logic
- **Custom metrics** for decision processing time, SLA violation risk, and trust score calculations
- **System metrics** for CPU, memory, and disk usage
- **Database metrics** for connection pools and query performance

### 2. Caching Layer
- **In-memory caching** for frequently accessed data (vehicle evaluations, route calculations)
- **Redis caching** for session data and temporary results
- **Cache hit rate monitoring** with automatic eviction policies
- **Refresh-ahead pattern** for critical data to prevent cache misses

### 3. Database Optimizations
- **Connection pooling** with optimized pool sizes and timeouts
- **Query optimization** with automatic index recommendations
- **Batch operations** for bulk inserts and updates
- **Prepared statements** for frequently executed queries
- **Automatic retry logic** with exponential backoff

### 4. Decision Engine Optimizations
- **Parallel vehicle evaluation** instead of sequential processing
- **Caching of constraint evaluations** to avoid redundant calculations
- **Early termination** when constraints fail
- **Optimized candidate vehicle filtering** with spatial indexes

### 5. Real-time Performance Monitoring
- **Performance thresholds** with automatic alerting
- **Trend analysis** for capacity planning
- **Optimization recommendations** based on current metrics
- **Health checks** with detailed status reporting

## Key Metrics Tracked

### HTTP Performance
- Request rate (requests/second)
- Response time (50th, 95th percentiles)
- Error rate by service
- Request duration histograms

### Decision Engine Performance
- Decision processing time
- Constraint evaluation duration
- Vehicle evaluation parallelization efficiency
- Cache hit rates for evaluations

### Database Performance
- Connection pool utilization
- Query execution time
- Slow query detection
- Index usage statistics

### Business Metrics
- Active vehicles by region/type
- Pending decisions by priority
- SLA violation risk levels
- Trust score calculation frequency

### System Resources
- CPU usage by service
- Memory consumption
- Database connections
- Cache memory usage

## Alert Thresholds

### Critical Alerts (Immediate Response)
- HTTP 95th percentile > 5 seconds
- Error rate > 1%
- Decision processing > 10 seconds
- SLA violation risk > 80%
- Service down > 1 minute

### Warning Alerts (Monitor Closely)
- HTTP 95th percentile > 2 seconds
- Memory usage > 80%
- Database connections > 80% of pool
- Cache hit rate < 80%
- Too many pending decisions (>100)

## Performance Optimization Features

### CacheService
```typescript
// Automatic caching with TTL and LRU eviction
const cache = createCacheService({
  defaultTTL: 300, // 5 minutes
  maxMemoryUsage: 50 * 1024 * 1024, // 50MB
});

// Refresh-ahead pattern
const data = await cache.getWithRefresh(
  'vehicle_eval_123',
  () => expensiveCalculation(),
  300, // TTL
  0.8  // Refresh when 80% of TTL elapsed
);
```

### OptimizedDatabasePool
```typescript
// Connection pool with monitoring
const pool = createDatabasePool({
  serviceName: 'decision-engine',
  max: 20,
  min: 2,
  idleTimeoutMillis: 30000,
  monitoringInterval: 30000,
});

// Automatic retry with exponential backoff
const result = await pool.query(sql, params, 2);
```

### QueryOptimizer
```typescript
// Optimized vehicle queries with spatial indexing
const optimizer = createQueryOptimizer();
const { query, params } = optimizer.generateVehicleQuery({
  region: 'bangalore',
  vehicleType: '2W',
  location: { lat: 12.9716, lng: 77.5946 },
  maxDistance: 5, // km
});
```

### PerformanceMonitor
```typescript
// Real-time performance monitoring
const monitor = createPerformanceMonitor({
  httpResponseTime: 5000,
  databaseQueryTime: 1000,
  memoryUsage: 80,
});

// Get optimization recommendations
const recommendations = monitor.getOptimizationRecommendations();
```

## Dashboard Configuration

### Thuranth Overview Dashboard
- **HTTP Request Rate**: Requests per second by service
- **Response Time**: 50th and 95th percentiles
- **Decision Processing**: Time taken for consolidation decisions
- **Active Vehicles**: Count by region and type
- **SLA Risk**: Heat map of violation risks
- **Cache Performance**: Hit rates and memory usage
- **Database**: Connection counts and query performance

### Custom Panels
- **Business KPIs**: Active vehicles, pending decisions, SLA compliance
- **Performance Trends**: Response time and error rate over time
- **Resource Utilization**: CPU, memory, and database usage
- **Alert Summary**: Current alerts and their severity

## Alerting Configuration

### Email Notifications
- **Critical alerts**: ops-team@thuranth.com (immediate)
- **Warning alerts**: dev-team@thuranth.com (within 30 minutes)

### Slack Integration
- **#alerts-critical**: For critical system issues
- **#alerts-warning**: For performance warnings

### Webhook Integration
- Custom webhook endpoints for integration with incident management systems
- Automatic ticket creation for critical alerts

## Maintenance

### Daily Tasks
- Review performance dashboards
- Check alert status and resolve issues
- Monitor resource utilization trends

### Weekly Tasks
- Analyze slow query reports
- Review cache hit rates and optimize
- Update alert thresholds based on trends

### Monthly Tasks
- Capacity planning based on growth trends
- Performance optimization review
- Update monitoring configurations

## Troubleshooting

### High Response Times
1. Check database query performance
2. Review cache hit rates
3. Analyze CPU and memory usage
4. Check for slow external API calls

### High Error Rates
1. Review application logs
2. Check database connectivity
3. Verify external service availability
4. Monitor resource exhaustion

### Memory Issues
1. Review cache sizes and eviction policies
2. Check for memory leaks in application code
3. Monitor garbage collection performance
4. Consider scaling resources

### Database Performance
1. Identify slow queries from logs
2. Check index usage and recommendations
3. Monitor connection pool utilization
4. Review query optimization opportunities

## Configuration Files

- `prometheus.yml`: Prometheus scraping configuration
- `alert_rules.yml`: Alert definitions and thresholds
- `alertmanager.yml`: Alert routing and notification setup
- `grafana/dashboards/`: Dashboard definitions
- `grafana/datasources/`: Data source configurations

## Security Considerations

- Metrics endpoints should be secured in production
- Grafana admin credentials should be changed
- Alert notifications should use encrypted channels
- Database exporters should use read-only credentials

## Scaling Considerations

- Prometheus storage retention based on data volume
- Grafana performance with large datasets
- Alert manager high availability setup
- Metrics cardinality management to prevent explosion