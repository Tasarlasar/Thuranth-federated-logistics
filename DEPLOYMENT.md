# PDCP Deployment Guide

This guide covers deploying the Post-Dispatch Consolidation Platform (PDCP) in various environments.

## 🚀 Quick Start (Development)

### Prerequisites
- Node.js 18+ and npm
- Docker and Docker Compose
- Google Maps API key

### Setup Steps

1. **Clone and install:**
```bash
git clone <repository-url>
cd pdcp
npm install
```

2. **Configure environment:**
```bash
cp .env.example .env
# Edit .env with your Google Maps API key and other settings
```

3. **Start infrastructure:**
```bash
npm run docker:up
```

4. **Start development servers:**
```bash
# Option 1: Start all services
npm run dev

# Option 2: Start only backend services
npm run dev:services

# Option 3: Start web app with required services
npm run dev:web
```

5. **Access applications:**
- Dispatcher Web App: http://localhost:3000
- API Gateway: http://localhost:3001
- Driver Mobile App: `cd apps/driver-mobile && npm run start`

## 🏗️ Architecture Overview

```
┌─────────────────┐    ┌─────────────────┐
│  Dispatcher Web │    │  Driver Mobile  │
│     (React)     │    │ (React Native)  │
└─────────┬───────┘    └─────────┬───────┘
          │                      │
          └──────────┬───────────┘
                     │
            ┌────────▼────────┐
            │   API Gateway   │
            │ (Auth, Routing) │
            └────────┬────────┘
                     │
        ┌────────────┼────────────┐
        │            │            │
   ┌────▼───┐  ┌────▼───┐  ┌────▼───┐
   │Decision│  │ Trust  │  │Notify  │
   │Engine  │  │Score   │  │Service │
   └────┬───┘  └────┬───┘  └────┬───┘
        │           │           │
        └───────────┼───────────┘
                    │
            ┌───────▼───────┐
            │   Database    │
            │ (PostgreSQL)  │
            └───────────────┘
```

## 🐳 Docker Deployment

### Development with Docker

```bash
# Start all services with Docker
docker-compose up -d

# View logs
docker-compose logs -f

# Scale services
docker-compose up -d --scale decision-engine=3

# Stop services
docker-compose down
```

### Production Docker Setup

1. **Create production environment file:**
```bash
cp .env.example .env.production
# Configure production values
```

2. **Build and deploy:**
```bash
# Build all services
docker-compose -f docker-compose.prod.yml build

# Start production stack
docker-compose -f docker-compose.prod.yml up -d
```

## ☁️ Cloud Deployment

### AWS Deployment

#### Using ECS (Recommended)

1. **Setup ECS Cluster:**
```bash
# Create ECS cluster
aws ecs create-cluster --cluster-name pdcp-cluster

# Create task definitions for each service
aws ecs register-task-definition --cli-input-json file://ecs/decision-engine-task.json
aws ecs register-task-definition --cli-input-json file://ecs/trust-score-engine-task.json
aws ecs register-task-definition --cli-input-json file://ecs/notification-service-task.json
```

2. **Setup RDS and ElastiCache:**
```bash
# Create RDS PostgreSQL instance
aws rds create-db-instance \
  --db-instance-identifier pdcp-postgres \
  --db-instance-class db.t3.micro \
  --engine postgres \
  --master-username pdcp_user \
  --master-user-password your-secure-password \
  --allocated-storage 20

# Create ElastiCache Redis cluster
aws elasticache create-cache-cluster \
  --cache-cluster-id pdcp-redis \
  --cache-node-type cache.t3.micro \
  --engine redis \
  --num-cache-nodes 1
```

3. **Deploy services:**
```bash
# Create services
aws ecs create-service \
  --cluster pdcp-cluster \
  --service-name decision-engine \
  --task-definition decision-engine:1 \
  --desired-count 2
```

#### Using Lambda (Serverless)

For serverless deployment, use the Serverless Framework:

```bash
# Install Serverless Framework
npm install -g serverless

# Deploy each service
cd services/decision-engine
serverless deploy --stage prod

cd ../trust-score-engine
serverless deploy --stage prod
```

### Google Cloud Platform

#### Using Cloud Run

```bash
# Build and push images
gcloud builds submit --tag gcr.io/PROJECT_ID/pdcp-decision-engine services/decision-engine
gcloud builds submit --tag gcr.io/PROJECT_ID/pdcp-trust-score-engine services/trust-score-engine

# Deploy services
gcloud run deploy decision-engine \
  --image gcr.io/PROJECT_ID/pdcp-decision-engine \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated

gcloud run deploy trust-score-engine \
  --image gcr.io/PROJECT_ID/pdcp-trust-score-engine \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated
```

### Azure Deployment

#### Using Container Instances

```bash
# Create resource group
az group create --name pdcp-rg --location eastus

# Deploy containers
az container create \
  --resource-group pdcp-rg \
  --name pdcp-decision-engine \
  --image your-registry/pdcp-decision-engine:latest \
  --dns-name-label pdcp-decision-engine \
  --ports 3001
```

## 🔧 Configuration Management

### Environment Variables

#### Required Variables
```bash
# Database
DATABASE_URL=postgresql://user:password@host:5432/pdcp
REDIS_URL=redis://host:6379

# Google Maps (Required)
GOOGLE_MAPS_API_KEY=your_api_key

# JWT Authentication
JWT_SECRET=your-super-secret-key
JWT_EXPIRES_IN=24h
```

#### Optional Variables
```bash
# Email notifications
SENDGRID_API_KEY=your_sendgrid_key
FROM_EMAIL=noreply@yourcompany.com

# SMS notifications
TWILIO_ACCOUNT_SID=your_twilio_sid
TWILIO_AUTH_TOKEN=your_twilio_token

# Push notifications
FIREBASE_PROJECT_ID=your_firebase_project
FIREBASE_PRIVATE_KEY=your_firebase_key
```

### Service Configuration

Each service can be configured via environment variables or configuration files:

```bash
# Decision Engine specific
DECISION_ENGINE_SHADOW_MODE=false
DECISION_ENGINE_MAX_CANDIDATES=10
DECISION_ENGINE_CONFIDENCE_THRESHOLD=70

# Trust Score Engine specific
TRUST_SCORE_CALCULATION_INTERVAL=3600000  # 1 hour
TRUST_SCORE_EVIDENCE_RETENTION_DAYS=90

# Notification Service specific
NOTIFICATION_RETRY_ATTEMPTS=3
NOTIFICATION_BATCH_SIZE=100
```

## 📊 Monitoring & Observability

### Health Checks

All services expose health check endpoints:

```bash
# Check service health
curl http://localhost:3001/api/v1/health

# Check all services via API Gateway
curl http://localhost:3001/api/v1/health/services
```

### Logging

Configure structured logging:

```bash
# Set log level
LOG_LEVEL=info  # debug, info, warn, error

# Enable JSON logging for production
LOG_FORMAT=json

# Log to file
LOG_FILE=/var/log/pdcp/app.log
```

### Metrics

Services expose Prometheus metrics at `/metrics`:

```bash
# Scrape metrics
curl http://localhost:3001/metrics
```

### Monitoring Stack

Deploy monitoring with Docker Compose:

```bash
# Start monitoring stack
docker-compose -f docker-compose.monitoring.yml up -d

# Access dashboards
# Grafana: http://localhost:3000
# Prometheus: http://localhost:9090
# AlertManager: http://localhost:9093
```

## 🔒 Security Considerations

### SSL/TLS Configuration

1. **Obtain SSL certificates:**
```bash
# Using Let's Encrypt
certbot certonly --standalone -d api.yourcompany.com
```

2. **Configure reverse proxy (Nginx):**
```nginx
server {
    listen 443 ssl;
    server_name api.yourcompany.com;
    
    ssl_certificate /etc/letsencrypt/live/api.yourcompany.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/api.yourcompany.com/privkey.pem;
    
    location / {
        proxy_pass http://localhost:3001;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

### Security Headers

The API Gateway automatically sets security headers:
- Content Security Policy
- X-Frame-Options
- X-Content-Type-Options
- Strict-Transport-Security

### Rate Limiting

Configure rate limits in production:

```bash
# API Gateway rate limits
RATE_LIMIT_WINDOW_MS=60000      # 1 minute
RATE_LIMIT_MAX_REQUESTS=100     # 100 requests per minute
RATE_LIMIT_SKIP_SUCCESSFUL=true # Only count failed requests
```

## 🚨 Troubleshooting

### Common Issues

#### Service Connection Errors
```bash
# Check service health
docker-compose ps
docker-compose logs service-name

# Restart specific service
docker-compose restart service-name
```

#### Database Connection Issues
```bash
# Check database connectivity
docker-compose exec postgres psql -U pdcp_user -d pdcp -c "SELECT 1;"

# Reset database
docker-compose down -v
docker-compose up -d postgres
```

#### Google Maps API Issues
```bash
# Verify API key is set
echo $GOOGLE_MAPS_API_KEY

# Check API quotas in Google Cloud Console
# Enable required APIs:
# - Maps JavaScript API
# - Distance Matrix API
# - Geocoding API
```

### Performance Tuning

#### Database Optimization
```sql
-- Create indexes for better performance
CREATE INDEX CONCURRENTLY idx_parcels_status ON parcels(status);
CREATE INDEX CONCURRENTLY idx_vehicles_status ON vehicles(status);
CREATE INDEX CONCURRENTLY idx_decisions_created_at ON consolidation_decisions(created_at);
```

#### Redis Configuration
```bash
# Optimize Redis for caching
redis-cli CONFIG SET maxmemory 256mb
redis-cli CONFIG SET maxmemory-policy allkeys-lru
```

#### Node.js Optimization
```bash
# Set Node.js options for production
NODE_OPTIONS="--max-old-space-size=2048"
UV_THREADPOOL_SIZE=16
```

## 📈 Scaling

### Horizontal Scaling

Scale services based on load:

```bash
# Scale decision engine
docker-compose up -d --scale decision-engine=3

# Scale with Kubernetes
kubectl scale deployment decision-engine --replicas=5
```

### Load Balancing

Use a load balancer (Nginx, HAProxy, or cloud load balancer):

```nginx
upstream decision_engine {
    server decision-engine-1:3001;
    server decision-engine-2:3001;
    server decision-engine-3:3001;
}

server {
    location /api/v1/decisions {
        proxy_pass http://decision_engine;
    }
}
```

### Database Scaling

1. **Read Replicas:**
```bash
# Configure read replicas for PostgreSQL
# Use read replicas for analytics and reporting queries
```

2. **Connection Pooling:**
```bash
# Use PgBouncer for connection pooling
DATABASE_URL=postgresql://user:password@pgbouncer:5432/pdcp
```

## 🔄 CI/CD Pipeline

### GitHub Actions

```yaml
# .github/workflows/deploy.yml
name: Deploy PDCP
on:
  push:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - run: npm ci
      - run: npm test

  deploy:
    needs: test
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Deploy to production
        run: |
          # Build and push Docker images
          # Deploy to cloud provider
```

### Deployment Checklist

Before deploying to production:

- [ ] Environment variables configured
- [ ] SSL certificates installed
- [ ] Database migrations run
- [ ] Health checks passing
- [ ] Monitoring configured
- [ ] Backup strategy in place
- [ ] Security scan completed
- [ ] Load testing performed
- [ ] Rollback plan prepared

## 📞 Support

For deployment issues:

1. Check the logs: `docker-compose logs -f`
2. Verify configuration: `docker-compose config`
3. Test connectivity: `curl http://localhost:3001/api/v1/health`
4. Review the troubleshooting section above
5. Open an issue in the repository

---

This deployment guide covers the most common scenarios. For specific cloud providers or custom setups, refer to their respective documentation.