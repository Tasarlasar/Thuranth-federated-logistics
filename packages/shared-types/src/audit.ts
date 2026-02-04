export interface AuditLog {
  id: string;
  userId: string;
  action: AuditAction;
  resource: string;
  resourceId: string;
  details: AuditDetails;
  ipAddress: string;
  userAgent: string;
  timestamp: Date;
  sessionId?: string;
}

export type AuditAction =
  | 'CREATE'
  | 'READ'
  | 'UPDATE'
  | 'DELETE'
  | 'APPROVE'
  | 'REJECT'
  | 'OVERRIDE'
  | 'LOGIN'
  | 'LOGOUT'
  | 'CONFIGURATION_CHANGE';

export interface AuditDetails {
  before?: Record<string, any>;
  after?: Record<string, any>;
  reason?: string;
  metadata?: Record<string, any>;
}

export interface AuditQuery {
  userId?: string;
  action?: AuditAction[];
  resource?: string;
  resourceId?: string;
  dateRange?: {
    start: Date;
    end: Date;
  };
  ipAddress?: string;
  sessionId?: string;
}

export interface ComplianceViolation {
  id: string;
  type: ViolationType;
  severity: ViolationSeverity;
  description: string;
  auditLogId: string;
  detectedAt: Date;
  resolvedAt?: Date;
  resolution?: string;
  assignedTo?: string;
}

export type ViolationType =
  | 'UNAUTHORIZED_ACCESS'
  | 'DATA_MODIFICATION'
  | 'SLA_VIOLATION'
  | 'POLICY_BREACH'
  | 'SECURITY_INCIDENT';

export type ViolationSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
