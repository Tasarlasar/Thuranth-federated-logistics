import { ServiceRegistryConfig } from './types';

export const defaultServiceRegistryConfig: ServiceRegistryConfig = {
  redisUrl: process.env.REDIS_URL || 'redis://localhost:6379',
  healthCheckInterval: parseInt(process.env.HEALTH_CHECK_INTERVAL || '30000'), // 30 seconds
  serviceTimeout: parseInt(process.env.SERVICE_TIMEOUT || '5000'), // 5 seconds
  retryAttempts: parseInt(process.env.RETRY_ATTEMPTS || '3'),
};

export const serviceEndpoints = {
  'decision-engine': {
    port: parseInt(process.env.DECISION_ENGINE_PORT || '3001'),
    healthPath: '/health',
    endpoints: [
      { method: 'POST' as const, path: '/api/v1/decisions/evaluate', description: 'Evaluate consolidation decision' },
      { method: 'GET' as const, path: '/api/v1/decisions/:id', description: 'Get decision by ID' },
      { method: 'POST' as const, path: '/api/v1/decisions/:id/approve', description: 'Approve decision' },
      { method: 'POST' as const, path: '/api/v1/decisions/:id/reject', description: 'Reject decision' },
    ],
  },
  'trust-score-engine': {
    port: parseInt(process.env.TRUST_SCORE_ENGINE_PORT || '3002'),
    healthPath: '/health',
    endpoints: [
      { method: 'GET' as const, path: '/api/v1/trust-scores/:partnerId', description: 'Get partner trust score' },
      { method: 'POST' as const, path: '/api/v1/trust-scores/update', description: 'Update trust score' },
      { method: 'GET' as const, path: '/api/v1/trust-scores/:partnerId/history', description: 'Get trust score history' },
    ],
  },
  'notification-service': {
    port: parseInt(process.env.NOTIFICATION_SERVICE_PORT || '3003'),
    healthPath: '/health',
    endpoints: [
      { method: 'POST' as const, path: '/api/v1/notifications/send', description: 'Send notification' },
      { method: 'GET' as const, path: '/api/v1/notifications/:userId', description: 'Get user notifications' },
      { method: 'POST' as const, path: '/api/v1/notifications/broadcast', description: 'Broadcast notification' },
    ],
  },
  'audit-service': {
    port: parseInt(process.env.AUDIT_SERVICE_PORT || '3005'),
    healthPath: '/health',
    endpoints: [
      { method: 'POST' as const, path: '/api/v1/audit/log', description: 'Log audit event' },
      { method: 'GET' as const, path: '/api/v1/audit/search', description: 'Search audit logs' },
      { method: 'GET' as const, path: '/api/v1/audit/reports', description: 'Generate audit reports' },
    ],
  },
  'blockchain-service': {
    port: parseInt(process.env.BLOCKCHAIN_SERVICE_PORT || '3006'),
    healthPath: '/health',
    endpoints: [
      { method: 'POST' as const, path: '/api/v1/blockchain/custody', description: 'Record custody transfer' },
      { method: 'GET' as const, path: '/api/v1/blockchain/custody/:parcelId', description: 'Get custody history' },
      { method: 'POST' as const, path: '/api/v1/blockchain/decision', description: 'Record decision' },
    ],
  },
  'configuration-service': {
    port: parseInt(process.env.CONFIGURATION_SERVICE_PORT || '3007'),
    healthPath: '/health',
    endpoints: [
      { method: 'GET' as const, path: '/api/v1/config', description: 'Get configuration' },
      { method: 'PUT' as const, path: '/api/v1/config', description: 'Update configuration' },
      { method: 'GET' as const, path: '/api/v1/config/history', description: 'Get configuration history' },
    ],
  },
};