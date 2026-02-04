import { Repository, DataSource, Between, In } from 'typeorm';
import { Injectable } from '@nestjs/common';
import { AuditLog, ComplianceViolation } from '../entities';
import { AuditQuery, ViolationType, ViolationSeverity } from '@thuranth/shared-types';
import { BaseRepository } from './BaseRepository';

@Injectable()
export class AuditRepository extends BaseRepository<AuditLog> {
  private complianceViolationRepository: Repository<ComplianceViolation>;

  constructor(dataSource: DataSource) {
    super(AuditLog, dataSource);
    this.complianceViolationRepository = dataSource.getRepository(ComplianceViolation);
  }

  async findByQuery(query: AuditQuery): Promise<AuditLog[]> {
    const queryBuilder = this.repository.createQueryBuilder('audit');

    if (query.userId) {
      queryBuilder.andWhere('audit.userId = :userId', { userId: query.userId });
    }

    if (query.action && query.action.length > 0) {
      queryBuilder.andWhere('audit.action IN (:...actions)', { actions: query.action });
    }

    if (query.resource) {
      queryBuilder.andWhere('audit.resource = :resource', { resource: query.resource });
    }

    if (query.resourceId) {
      queryBuilder.andWhere('audit.resourceId = :resourceId', { resourceId: query.resourceId });
    }

    if (query.dateRange) {
      queryBuilder.andWhere('audit.timestamp BETWEEN :start AND :end', {
        start: query.dateRange.start,
        end: query.dateRange.end,
      });
    }

    if (query.ipAddress) {
      queryBuilder.andWhere('audit.ipAddress = :ipAddress', { ipAddress: query.ipAddress });
    }

    if (query.sessionId) {
      queryBuilder.andWhere('audit.sessionId = :sessionId', { sessionId: query.sessionId });
    }

    return queryBuilder
      .orderBy('audit.timestamp', 'DESC')
      .limit(1000) // Prevent excessive results
      .getMany();
  }

  async createComplianceViolation(violation: Omit<ComplianceViolation, 'id' | 'detectedAt' | 'updatedAt'>): Promise<ComplianceViolation> {
    const newViolation = this.complianceViolationRepository.create(violation);
    return this.complianceViolationRepository.save(newViolation);
  }

  async findComplianceViolations(filters?: {
    type?: ViolationType[];
    severity?: ViolationSeverity[];
    resolved?: boolean;
    dateRange?: { start: Date; end: Date };
  }): Promise<ComplianceViolation[]> {
    const queryBuilder = this.complianceViolationRepository.createQueryBuilder('violation')
      .leftJoinAndSelect('violation.auditLog', 'auditLog');

    if (filters?.type && filters.type.length > 0) {
      queryBuilder.andWhere('violation.type IN (:...types)', { types: filters.type });
    }

    if (filters?.severity && filters.severity.length > 0) {
      queryBuilder.andWhere('violation.severity IN (:...severities)', { severities: filters.severity });
    }

    if (filters?.resolved !== undefined) {
      if (filters.resolved) {
        queryBuilder.andWhere('violation.resolvedAt IS NOT NULL');
      } else {
        queryBuilder.andWhere('violation.resolvedAt IS NULL');
      }
    }

    if (filters?.dateRange) {
      queryBuilder.andWhere('violation.detectedAt BETWEEN :start AND :end', {
        start: filters.dateRange.start,
        end: filters.dateRange.end,
      });
    }

    return queryBuilder
      .orderBy('violation.detectedAt', 'DESC')
      .getMany();
  }

  async resolveComplianceViolation(id: string, resolution: string, resolvedBy: string): Promise<ComplianceViolation | null> {
    const violation = await this.complianceViolationRepository.findOne({ where: { id } });
    if (!violation) {
      return null;
    }

    violation.resolvedAt = new Date();
    violation.resolution = resolution;
    violation.assignedTo = resolvedBy;

    return this.complianceViolationRepository.save(violation);
  }

  async getAuditStatistics(dateRange?: { start: Date; end: Date }): Promise<{
    totalLogs: number;
    actionBreakdown: Record<string, number>;
    userActivity: Record<string, number>;
    resourceActivity: Record<string, number>;
  }> {
    const queryBuilder = this.repository.createQueryBuilder('audit');

    if (dateRange) {
      queryBuilder.where('audit.timestamp BETWEEN :start AND :end', {
        start: dateRange.start,
        end: dateRange.end,
      });
    }

    const totalLogs = await queryBuilder.getCount();

    const actionBreakdown = await queryBuilder
      .select('audit.action', 'action')
      .addSelect('COUNT(*)', 'count')
      .groupBy('audit.action')
      .getRawMany()
      .then(results => 
        results.reduce((acc, { action, count }) => {
          acc[action] = parseInt(count);
          return acc;
        }, {} as Record<string, number>)
      );

    const userActivity = await queryBuilder
      .select('audit.userId', 'userId')
      .addSelect('COUNT(*)', 'count')
      .groupBy('audit.userId')
      .orderBy('count', 'DESC')
      .limit(10)
      .getRawMany()
      .then(results => 
        results.reduce((acc, { userId, count }) => {
          acc[userId] = parseInt(count);
          return acc;
        }, {} as Record<string, number>)
      );

    const resourceActivity = await queryBuilder
      .select('audit.resource', 'resource')
      .addSelect('COUNT(*)', 'count')
      .groupBy('audit.resource')
      .orderBy('count', 'DESC')
      .getRawMany()
      .then(results => 
        results.reduce((acc, { resource, count }) => {
          acc[resource] = parseInt(count);
          return acc;
        }, {} as Record<string, number>)
      );

    return {
      totalLogs,
      actionBreakdown,
      userActivity,
      resourceActivity,
    };
  }
}