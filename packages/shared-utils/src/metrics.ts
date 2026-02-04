import { register, collectDefaultMetrics, Counter, Histogram, Gauge } from 'prom-client';

// Initialize default metrics collection
collectDefaultMetrics({ register });

// Custom metrics for Thuranth platform
export const httpRequestsTotal = new Counter({
  name: 'http_requests_total',
  help: 'Total number of HTTP requests',
  labelNames: ['method', 'route', 'status_code', 'service'],
  registers: [register],
});

export const httpRequestDuration = new Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'service'],
  buckets: [0.1, 0.3, 0.5, 0.7, 1, 3, 5, 7, 10],
  registers: [register],
});

export const decisionEngineProcessingTime = new Histogram({
  name: 'decision_engine_processing_seconds',
  help: 'Time taken to process consolidation decisions',
  labelNames: ['decision_type', 'constraint_result'],
  buckets: [0.1, 0.5, 1, 2, 5, 10],
  registers: [register],
});

export const activeVehiclesGauge = new Gauge({
  name: 'active_vehicles_total',
  help: 'Number of active vehicles in the system',
  labelNames: ['region', 'vehicle_type'],
  registers: [register],
});

export const pendingDecisionsGauge = new Gauge({
  name: 'pending_decisions_total',
  help: 'Number of pending consolidation decisions',
  labelNames: ['priority'],
  registers: [register],
});

export const trustScoreCalculationTime = new Histogram({
  name: 'trust_score_calculation_seconds',
  help: 'Time taken to calculate trust scores',
  labelNames: ['partner_type'],
  buckets: [0.01, 0.05, 0.1, 0.5, 1],
  registers: [register],
});

export const blockchainTransactionTime = new Histogram({
  name: 'blockchain_transaction_seconds',
  help: 'Time taken for blockchain transactions',
  labelNames: ['transaction_type', 'status'],
  buckets: [0.5, 1, 2, 5, 10, 30],
  registers: [register],
});

export const cacheHitRate = new Counter({
  name: 'cache_operations_total',
  help: 'Total cache operations',
  labelNames: ['operation', 'result', 'cache_type'],
  registers: [register],
});

export const databaseConnectionsGauge = new Gauge({
  name: 'database_connections_active',
  help: 'Number of active database connections',
  labelNames: ['database', 'service'],
  registers: [register],
});

export const slaViolationRisk = new Gauge({
  name: 'sla_violation_risk',
  help: 'Current SLA violation risk level (0-1)',
  labelNames: ['vehicle_id', 'route_id'],
  registers: [register],
});

export const notificationDeliveryTime = new Histogram({
  name: 'notification_delivery_seconds',
  help: 'Time taken to deliver notifications',
  labelNames: ['channel', 'priority'],
  buckets: [0.1, 0.5, 1, 2, 5],
  registers: [register],
});

// Export the registry for metrics endpoint
export { register as metricsRegistry };

// Utility function to record HTTP request metrics
export function recordHttpRequest(
  method: string,
  route: string,
  statusCode: number,
  duration: number,
  service: string
) {
  httpRequestsTotal.inc({ method, route, status_code: statusCode.toString(), service });
  httpRequestDuration.observe({ method, route, service }, duration);
}

// Utility function to record decision processing metrics
export function recordDecisionProcessing(
  decisionType: string,
  constraintResult: string,
  duration: number
) {
  decisionEngineProcessingTime.observe({ decision_type: decisionType, constraint_result: constraintResult }, duration);
}

// Utility function to update active vehicles count
export function updateActiveVehicles(region: string, vehicleType: string, count: number) {
  activeVehiclesGauge.set({ region, vehicle_type: vehicleType }, count);
}

// Utility function to update pending decisions count
export function updatePendingDecisions(priority: string, count: number) {
  pendingDecisionsGauge.set({ priority }, count);
}

// Utility function to record trust score calculation
export function recordTrustScoreCalculation(partnerType: string, duration: number) {
  trustScoreCalculationTime.observe({ partner_type: partnerType }, duration);
}

// Utility function to record blockchain transaction
export function recordBlockchainTransaction(
  transactionType: string,
  status: string,
  duration: number
) {
  blockchainTransactionTime.observe({ transaction_type: transactionType, status }, duration);
}

// Utility function to record cache operations
export function recordCacheOperation(operation: string, result: string, cacheType: string) {
  cacheHitRate.inc({ operation, result, cache_type: cacheType });
}

// Utility function to update database connections
export function updateDatabaseConnections(database: string, service: string, count: number) {
  databaseConnectionsGauge.set({ database, service }, count);
}

// Utility function to update SLA violation risk
export function updateSLAViolationRisk(vehicleId: string, routeId: string, risk: number) {
  slaViolationRisk.set({ vehicle_id: vehicleId, route_id: routeId }, risk);
}

// Utility function to record notification delivery
export function recordNotificationDelivery(channel: string, priority: string, duration: number) {
  notificationDeliveryTime.observe({ channel, priority }, duration);
}