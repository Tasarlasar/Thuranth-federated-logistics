# Thuranth Platform Integration Guide

This document describes the integration and system wiring implemented for the Thuranth platform microservices architecture.

## Overview

The Thuranth platform consists of multiple microservices that work together to provide intelligent parcel consolidation capabilities. The integration layer provides:

- **Service Discovery**: Automatic service registration and health monitoring
- **API Gateway**: Centralized routing, authentication, and rate limiting
- **Workflow Orchestration**: End-to-end business process automation
- **Inter-service Authentication**: Secure service-to-service communication
- **Health Monitoring**: Comprehensive system health checks

## Architecture Components

### 1. Service Discovery (`@thuranth/service-discovery`)

**Purpose**: Enables services to find and communicate with each other dynamically.

**Key Features**:
- Redis-based service registry
- Automatic health checking (30-second intervals)
- Service metrics tracking
- Graceful degradation when services are unavailable

**Usage**:
```typescript
import { ServiceRegistry } from '@thuranth/service-discovery';

const registry = new ServiceRegistry({
  redisUrl: 'redis://localhost:6379',
  healthCheckInterval: 30000,
});

await registry.initialize();
await registry.registerService({
  name: 'decision-engine',
  host: 'localhost',
  port: 3001,
  protocol: 'http',
  healthEndpoint: '/health',
});
```

### 2. API Gateway

**Purpose**: Single entry point for all client requests with routing, authentication, and monitoring.

**Key Features**:
- Dynamic service routing based on service discovery
- JWT-based authentication
- Rate limiting (10 req/sec, 100 req/min, 1000 req/15min)
- Request correlation tracking
- Service health monitoring
- Automatic failover and retry logic

**Endpoints**:
- `/api/v1/decisions/*` → Decision Engine Service
- `/api/v1/trust-scores/*` → Trust Score Engine Service
- `/api/v1/notifications/*` → Notification Service
- `/api/v1/audit/*` → Audit Service
- `/api/v1/blockchain/*` → Blockchain Service
- `/api/v1/config/*` → Configuration Service
- `/api/v1/workflows/*` → Workflow orchestration

### 3. Workflow Engine (`@thuranth/workflow-engine`)

**Purpose**: Orchestrates complex business processes across multiple services.

**Key Features**:
- Declarative workflow definitions
- Automatic retry and error handling
- Rollback capabilities
- Step-by-step execution tracking
- Template-based input/output mapping

**Available Workflows**:

#### Consolidation Workflow
Handles the complete parcel consolidation process:
1. Evaluate consolidation decision
2. Notify dispatcher
3. Wait for approval
4. Execute consolidation
5. Notify driver
6. Log audit events

#### Custody Transfer Workflow
Manages parcel custody transfers with blockchain recording:
1. Validate custody transfer
2. Record local custody
3. Record blockchain custody
4. Update trust scores
5. Notify stakeholders
6. Log audit events

#### Trust Score Update Workflow
Updates partner trust scores based on performance:
1. Validate performance event
2. Calculate score impact
3. Update trust score
4. Check thresholds and alerts
5. Update partner status
6. Record blockchain event
7. Notify partner

#### Configuration Change Workflow
Handles system configuration changes:
1. Validate configuration
2. Check approval requirements
3. Backup current configuration
4. Apply changes
5. Validate applied configuration
6. Notify affected services
7. Update configuration history

### 4. Inter-service Authentication

**Purpose**: Secure communication between microservices.

**Key Features**:
- Token-based authentication with signatures
- Service identity verification
- Automatic token generation and validation
- 5-minute token expiration

**Usage**:
```typescript
import { ServiceAuthenticator, createServiceAuthHeaders } from '@thuranth/service-discovery';

const auth = new ServiceAuthenticator({
  serviceName: 'decision-engine',
  secretKey: process.env.SERVICE_SECRET_KEY,
  tokenExpirationMs: 300000,
});

const headers = createServiceAuthHeaders(auth);
// Headers include: x-service-token, x-service-name
```

## Service Configuration

### Environment Variables

All services use the following environment variables for integration:

```bash
# Service Discovery
REDIS_URL=redis://localhost:6379
SERVICE_SECRET_KEY=your-service-secret-key

# Service Identification
SERVICE_HOST=localhost
SERVICE_VERSION=1.0.0

# Health Monitoring
HEALTH_CHECK_INTERVAL=30000
SERVICE_TIMEOUT=5000
RETRY_ATTEMPTS=3

# API Gateway
JWT_SECRET=your-jwt-secret
ALLOWED_ORIGINS=http://localhost:3000,http://localhost:19006
```

### Service Ports

- **API Gateway**: 3001
- **Decision Engine**: 3001 (internal)
- **Trust Score Engine**: 3002
- **Notification Service**: 3003
- **Audit Service**: 3005
- **Blockchain Service**: 3006
- **Configuration Service**: 3007

## Docker Deployment

### Development Setup

```bash
# Start core infrastructure
docker compose up postgres redis

# Start all services
docker compose --profile services up

# Start with blockchain
docker compose --profile services --profile blockchain up
```

### Production Setup

```bash
# Create environment file
cp .env.example .env
# Edit .env with production values

# Start all services
docker compose --profile services up -d
```

## Health Monitoring

### Service Health Endpoints

Each service exposes health endpoints:

- `GET /health` - Basic health status
- `GET /health/detailed` - Detailed health with dependencies

### API Gateway Health Aggregation

- `GET /api/v1/health` - Overall system health
- `GET /api/v1/health/services` - Individual service health
- `GET /api/v1/health/routes` - Available routes

### Health Check Response Format

```json
{
  "status": "healthy|degraded|unhealthy",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "version": "1.0.0",
  "services": {
    "decision-engine": true,
    "trust-score-engine": true,
    "notification-service": false
  },
  "uptime": 3600,
  "memory": {
    "rss": 50331648,
    "heapTotal": 20971520,
    "heapUsed": 15728640
  }
}
```

## Workflow Execution

### Starting a Workflow

```bash
# Consolidation workflow
curl -X POST http://localhost:3001/api/v1/workflows/consolidation/execute \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <jwt-token>" \
  -d '{
    "parcelId": "P123456",
    "pickupLocation": {"lat": 12.9716, "lng": 77.5946},
    "deliveryLocation": {"lat": 12.9352, "lng": 77.6245},
    "weight": 2.5,
    "volume": 1000,
    "slaDeadline": "2024-01-01T18:00:00Z",
    "priority": "NORMAL"
  }'
```

### Monitoring Workflow Execution

```bash
# Get execution status
curl http://localhost:3001/api/v1/workflows/execution/{executionId}/status

# Get full execution details
curl http://localhost:3001/api/v1/workflows/execution/{executionId}
```

## Error Handling and Resilience

### Service Discovery Resilience
- Automatic service re-registration on failure
- Health check retries with exponential backoff
- Graceful degradation when Redis is unavailable

### API Gateway Resilience
- Circuit breaker pattern for failing services
- Automatic service discovery and failover
- Request timeout and retry logic
- Graceful error responses

### Workflow Resilience
- Step-level retry with exponential backoff
- Automatic rollback on critical failures
- Comprehensive error logging and audit trails
- Dead letter queue for failed workflows

## Monitoring and Observability

### Metrics Collection
- Request count and response times per service
- Error rates and success rates
- Service availability and health status
- Workflow execution statistics

### Logging
- Structured logging with correlation IDs
- Request/response logging at API Gateway
- Workflow step execution logging
- Error and exception logging

### Audit Trail
- All workflow executions logged
- Service-to-service communication tracked
- Configuration changes audited
- User actions recorded

## Security Considerations

### Authentication and Authorization
- JWT tokens for user authentication
- Service-to-service token authentication
- Role-based access control
- API rate limiting

### Network Security
- Internal service communication on private network
- TLS encryption for external communication
- Service mesh ready architecture
- Firewall rules for service isolation

### Data Protection
- Sensitive data encryption at rest
- Secure credential management
- Audit logging for compliance
- Data retention policies

## Troubleshooting

### Common Issues

1. **Service Discovery Issues**
   - Check Redis connectivity
   - Verify service registration
   - Review health check logs

2. **API Gateway Issues**
   - Check service discovery status
   - Verify JWT token validity
   - Review rate limiting settings

3. **Workflow Execution Issues**
   - Check service availability
   - Review workflow step logs
   - Verify input data format

4. **Inter-service Communication Issues**
   - Verify service authentication tokens
   - Check network connectivity
   - Review service endpoint configurations

### Debug Commands

```bash
# Check service registry
redis-cli SMEMBERS services:active
redis-cli HGETALL service:decision-engine

# Check API Gateway health
curl http://localhost:3001/api/v1/health/services

# Check workflow definitions
curl http://localhost:3001/api/v1/workflows/definitions

# Check service logs
docker compose logs decision-engine
docker compose logs api-gateway
```

## Development Guidelines

### Adding New Services

1. Implement health endpoints (`/health`, `/health/detailed`)
2. Register with service discovery on startup
3. Add service authentication
4. Update API Gateway routing
5. Add Docker configuration
6. Update documentation

### Creating New Workflows

1. Define workflow in TypeScript
2. Register with workflow engine
3. Add API endpoints
4. Implement error handling
5. Add monitoring and logging
6. Write integration tests

### Testing Integration

1. Unit tests for individual components
2. Integration tests for service communication
3. End-to-end workflow tests
4. Load testing for performance
5. Chaos engineering for resilience

This integration layer provides a robust, scalable, and maintainable foundation for the Thuranth platform's microservices architecture.