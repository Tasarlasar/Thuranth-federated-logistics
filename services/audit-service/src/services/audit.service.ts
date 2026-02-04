import { Injectable, Logger } from '@nestjs/common';
import { AuditRepository } from '../../../packages/database/src';
import { AuditLog, AuditAction, AuditDetails, AuditQuery } from '../../../packages/shared-types/src';
import * as winston from 'winston';
import DailyRotateFile from 'winston-daily-rotate-file';

export interface AuditContext {
  userId: string;
  ipAddress: string;
  userAgent: string;
  sessionId?: string;
  correlationId?: string;
  requestId?: string;
}

export interface CreateAuditLogRequest {
  action: AuditAction;
  resource: string;
  resourceId: string;
  details: AuditDetails;
  context: AuditContext;
}

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);
  private readonly structuredLogger: winston.Logger;

  constructor(private readonly auditRepository: AuditRepository) {
    // Configure structured logging with daily rotation
    this.structuredLogger = winston.createLogger({
      level: 'info',
      format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.errors({ stack: true }),
        winston.format.json()
      ),
      transports: [
        new DailyRotateFile({
          filename: 'logs/audit-%DATE%.log',
          datePattern: 'YYYY-MM-DD',
          maxSize: '100m',
          maxFiles: '30d',
          zippedArchive: true,
        }),
        new DailyRotateFile({
          filename: 'logs/audit-error-%DATE%.log',
          datePattern: 'YYYY-MM-DD',
          level: 'error',
          maxSize: '100m',
          maxFiles: '30d',
          zippedArchive: true,
        }),
      ],
    });

    // Add console transport for development
    if (process.env.NODE_ENV !== 'production') {
      this.structuredLogger.add(new winston.transports.Console({
        format: winston.format.combine(
          winston.format.colorize(),
          winston.format.simple()
        )
      }));
    }
  }

  async logAction(request: CreateAuditLogRequest): Promise<AuditLog> {
    try {
      // Create audit log entry in database
      const auditLog = await this.auditRepository.create({
        userId: request.context.userId,
        action: request.action,
        resource: request.resource,
        resourceId: request.resourceId,
        details: request.details,
        ipAddress: request.context.ipAddress,
        userAgent: request.context.userAgent,
        sessionId: request.context.sessionId,
        correlationId: request.context.correlationId,
        requestId: request.context.requestId,
        timestamp: new Date(),
      });

      // Log to structured file system
      this.structuredLogger.info('Audit log created', {
        auditLogId: auditLog.id,
        userId: request.context.userId,
        action: request.action,
        resource: request.resource,
        resourceId: request.resourceId,
        ipAddress: request.context.ipAddress,
        sessionId: request.context.sessionId,
        correlationId: request.context.correlationId,
        requestId: request.context.requestId,
        details: request.details,
      });

      return auditLog;
    } catch (error) {
      this.logger.error('Failed to create audit log', error);
      
      // Fallback to file logging if database fails
      this.structuredLogger.error('Audit log creation failed - fallback to file', {
        error: error.message,
        userId: request.context.userId,
        action: request.action,
        resource: request.resource,
        resourceId: request.resourceId,
        details: request.details,
      });

      throw error;
    }
  }

  async logDecision(
    decisionId: string,
    parcelId: string,
    vehicleId: string | null,
    decision: 'APPROVE' | 'REJECT',
    constraints: any,
    context: AuditContext,
    rationale?: string
  ): Promise<AuditLog> {
    return this.logAction({
      action: decision === 'APPROVE' ? 'APPROVE' : 'REJECT',
      resource: 'consolidation_decision',
      resourceId: decisionId,
      details: {
        metadata: {
          parcelId,
          vehicleId,
          decision,
          constraints,
          rationale,
          decisionTree: this.buildDecisionTree(constraints),
        },
      },
      context,
    });
  }

  async logUserAction(
    action: AuditAction,
    resource: string,
    resourceId: string,
    context: AuditContext,
    before?: any,
    after?: any,
    reason?: string
  ): Promise<AuditLog> {
    return this.logAction({
      action,
      resource,
      resourceId,
      details: {
        before,
        after,
        reason,
        metadata: {
          changeSet: this.calculateChangeSet(before, after),
        },
      },
      context,
    });
  }

  async logDataModification(
    resource: string,
    resourceId: string,
    before: any,
    after: any,
    context: AuditContext,
    reason?: string
  ): Promise<AuditLog> {
    return this.logAction({
      action: 'UPDATE',
      resource,
      resourceId,
      details: {
        before: this.sanitizeData(before),
        after: this.sanitizeData(after),
        reason,
        metadata: {
          changeSet: this.calculateChangeSet(before, after),
          modificationTimestamp: new Date().toISOString(),
        },
      },
      context,
    });
  }

  async logConfigurationChange(
    configKey: string,
    oldValue: any,
    newValue: any,
    context: AuditContext,
    reason?: string
  ): Promise<AuditLog> {
    return this.logAction({
      action: 'CONFIGURATION_CHANGE',
      resource: 'system_configuration',
      resourceId: configKey,
      details: {
        before: { [configKey]: oldValue },
        after: { [configKey]: newValue },
        reason,
        metadata: {
          configurationKey: configKey,
          changeTimestamp: new Date().toISOString(),
        },
      },
      context,
    });
  }

  async queryAuditLogs(query: AuditQuery): Promise<AuditLog[]> {
    try {
      return await this.auditRepository.findByQuery(query);
    } catch (error) {
      this.logger.error('Failed to query audit logs', error);
      throw error;
    }
  }

  async getAuditStatistics(dateRange?: { start: Date; end: Date }) {
    try {
      return await this.auditRepository.getAuditStatistics(dateRange);
    } catch (error) {
      this.logger.error('Failed to get audit statistics', error);
      throw error;
    }
  }

  private buildDecisionTree(constraints: any): any {
    return {
      constraintEvaluations: Object.keys(constraints).map(key => ({
        constraint: key,
        result: constraints[key],
        passed: constraints[key]?.passed || false,
        reason: constraints[key]?.reason,
      })),
      overallResult: Object.values(constraints).every((c: any) => c?.passed),
    };
  }

  private calculateChangeSet(before: any, after: any): any {
    if (!before || !after) {
      return { type: before ? 'DELETE' : 'CREATE' };
    }

    const changes: any = {};
    const allKeys = new Set([...Object.keys(before), ...Object.keys(after)]);

    for (const key of allKeys) {
      if (before[key] !== after[key]) {
        changes[key] = {
          from: before[key],
          to: after[key],
        };
      }
    }

    return {
      type: 'UPDATE',
      changes,
      changeCount: Object.keys(changes).length,
    };
  }

  private sanitizeData(data: any): any {
    if (!data) return data;

    // Remove sensitive fields
    const sensitiveFields = ['password', 'token', 'secret', 'key', 'credential'];
    const sanitized = { ...data };

    const sanitizeObject = (obj: any): any => {
      if (typeof obj !== 'object' || obj === null) return obj;

      const result = Array.isArray(obj) ? [] : {};
      
      for (const [key, value] of Object.entries(obj)) {
        if (sensitiveFields.some(field => key.toLowerCase().includes(field))) {
          result[key] = '[REDACTED]';
        } else if (typeof value === 'object') {
          result[key] = sanitizeObject(value);
        } else {
          result[key] = value;
        }
      }

      return result;
    };

    return sanitizeObject(sanitized);
  }
}