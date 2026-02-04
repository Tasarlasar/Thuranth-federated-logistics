import { Injectable, Logger } from '@nestjs/common';
import { AuditRepository } from '../../../packages/database/src';
import { AuditQuery, AuditAction, ViolationType, ViolationSeverity } from '../../../packages/shared-types/src';

export interface AuditReport {
  id: string;
  title: string;
  description: string;
  generatedAt: Date;
  generatedBy: string;
  parameters: AuditReportParameters;
  data: any;
  format: ReportFormat;
}

export interface AuditReportParameters {
  dateRange: { start: Date; end: Date };
  filters?: AuditQuery;
  includeViolations?: boolean;
  includeStatistics?: boolean;
  groupBy?: 'user' | 'action' | 'resource' | 'day' | 'hour';
}

export type ReportFormat = 'JSON' | 'CSV' | 'PDF';

export interface ComplianceReport {
  summary: {
    totalViolations: number;
    resolvedViolations: number;
    unresolvedViolations: number;
    averageResolutionTime: number; // in hours
  };
  violationsByType: Record<ViolationType, number>;
  violationsBySeverity: Record<ViolationSeverity, number>;
  violationsTrend: Array<{
    date: string;
    count: number;
    resolved: number;
  }>;
  topViolators: Array<{
    userId: string;
    violationCount: number;
    lastViolation: Date;
  }>;
}

@Injectable()
export class ReportingService {
  private readonly logger = new Logger(ReportingService.name);

  constructor(private readonly auditRepository: AuditRepository) {}

  async generateAuditReport(
    parameters: AuditReportParameters,
    generatedBy: string,
    format: ReportFormat = 'JSON'
  ): Promise<AuditReport> {
    try {
      this.logger.log(`Generating audit report for ${generatedBy}`);

      const reportData: any = {
        summary: {},
        logs: [],
        statistics: {},
        violations: [],
      };

      // Get audit logs based on parameters
      const query: AuditQuery = {
        dateRange: parameters.dateRange,
        ...parameters.filters,
      };

      const logs = await this.auditRepository.findByQuery(query);
      reportData.logs = logs;

      // Generate statistics if requested
      if (parameters.includeStatistics) {
        const statistics = await this.auditRepository.getAuditStatistics(parameters.dateRange);
        reportData.statistics = statistics;
        reportData.summary = {
          totalLogs: statistics.totalLogs,
          dateRange: parameters.dateRange,
          mostActiveUser: this.getMostActiveUser(statistics.userActivity),
          mostCommonAction: this.getMostCommonAction(statistics.actionBreakdown),
        };
      }

      // Include compliance violations if requested
      if (parameters.includeViolations) {
        const violations = await this.auditRepository.findComplianceViolations({
          dateRange: parameters.dateRange,
        });
        reportData.violations = violations;
      }

      // Group data if requested
      if (parameters.groupBy) {
        reportData.groupedData = this.groupAuditData(logs, parameters.groupBy);
      }

      const report: AuditReport = {
        id: this.generateReportId(),
        title: `Audit Report - ${parameters.dateRange.start.toISOString().split('T')[0]} to ${parameters.dateRange.end.toISOString().split('T')[0]}`,
        description: 'Comprehensive audit log report with statistics and compliance information',
        generatedAt: new Date(),
        generatedBy,
        parameters,
        data: reportData,
        format,
      };

      this.logger.log(`Audit report generated: ${report.id}`);
      return report;

    } catch (error) {
      this.logger.error('Failed to generate audit report', error);
      throw error;
    }
  }

  async generateComplianceReport(
    dateRange: { start: Date; end: Date },
    generatedBy: string
  ): Promise<ComplianceReport> {
    try {
      this.logger.log(`Generating compliance report for ${generatedBy}`);

      const violations = await this.auditRepository.findComplianceViolations({ dateRange });

      const resolvedViolations = violations.filter(v => v.resolvedAt);
      const unresolvedViolations = violations.filter(v => !v.resolvedAt);

      // Calculate average resolution time
      const resolutionTimes = resolvedViolations
        .filter(v => v.resolvedAt && v.detectedAt)
        .map(v => {
          const detected = new Date(v.detectedAt).getTime();
          const resolved = new Date(v.resolvedAt!).getTime();
          return (resolved - detected) / (1000 * 60 * 60); // Convert to hours
        });

      const averageResolutionTime = resolutionTimes.length > 0
        ? resolutionTimes.reduce((sum, time) => sum + time, 0) / resolutionTimes.length
        : 0;

      // Group violations by type
      const violationsByType = violations.reduce((acc, v) => {
        acc[v.type] = (acc[v.type] || 0) + 1;
        return acc;
      }, {} as Record<ViolationType, number>);

      // Group violations by severity
      const violationsBySeverity = violations.reduce((acc, v) => {
        acc[v.severity] = (acc[v.severity] || 0) + 1;
        return acc;
      }, {} as Record<ViolationSeverity, number>);

      // Generate violations trend (daily)
      const violationsTrend = this.generateViolationsTrend(violations, dateRange);

      // Find top violators
      const topViolators = await this.getTopViolators(dateRange);

      const report: ComplianceReport = {
        summary: {
          totalViolations: violations.length,
          resolvedViolations: resolvedViolations.length,
          unresolvedViolations: unresolvedViolations.length,
          averageResolutionTime,
        },
        violationsByType,
        violationsBySeverity,
        violationsTrend,
        topViolators,
      };

      this.logger.log('Compliance report generated successfully');
      return report;

    } catch (error) {
      this.logger.error('Failed to generate compliance report', error);
      throw error;
    }
  }

  async generateUserActivityReport(
    userId: string,
    dateRange: { start: Date; end: Date }
  ): Promise<{
    user: string;
    totalActions: number;
    actionBreakdown: Record<AuditAction, number>;
    resourceActivity: Record<string, number>;
    violations: number;
    timeline: Array<{
      date: string;
      actions: number;
    }>;
  }> {
    try {
      const query: AuditQuery = {
        userId,
        dateRange,
      };

      const logs = await this.auditRepository.findByQuery(query);
      const violations = await this.auditRepository.findComplianceViolations({
        dateRange,
      });

      const userViolations = violations.filter(v => 
        logs.some(log => log.id === v.auditLogId)
      );

      const actionBreakdown = logs.reduce((acc, log) => {
        acc[log.action] = (acc[log.action] || 0) + 1;
        return acc;
      }, {} as Record<AuditAction, number>);

      const resourceActivity = logs.reduce((acc, log) => {
        acc[log.resource] = (acc[log.resource] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      const timeline = this.generateUserTimeline(logs, dateRange);

      return {
        user: userId,
        totalActions: logs.length,
        actionBreakdown,
        resourceActivity,
        violations: userViolations.length,
        timeline,
      };

    } catch (error) {
      this.logger.error(`Failed to generate user activity report for ${userId}`, error);
      throw error;
    }
  }

  async exportReportToCSV(report: AuditReport): Promise<string> {
    try {
      const logs = report.data.logs || [];
      
      if (logs.length === 0) {
        return 'No data available for export';
      }

      // CSV headers
      const headers = [
        'Timestamp',
        'User ID',
        'Action',
        'Resource',
        'Resource ID',
        'IP Address',
        'User Agent',
        'Session ID',
        'Details'
      ];

      // CSV rows
      const rows = logs.map((log: any) => [
        log.timestamp,
        log.userId,
        log.action,
        log.resource,
        log.resourceId,
        log.ipAddress,
        log.userAgent,
        log.sessionId || '',
        JSON.stringify(log.details)
      ]);

      // Combine headers and rows
      const csvContent = [headers, ...rows]
        .map(row => row.map(field => `"${String(field).replace(/"/g, '""')}"`).join(','))
        .join('\n');

      return csvContent;

    } catch (error) {
      this.logger.error('Failed to export report to CSV', error);
      throw error;
    }
  }

  private generateReportId(): string {
    return `audit-report-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  private getMostActiveUser(userActivity: Record<string, number>): string {
    return Object.entries(userActivity)
      .sort(([, a], [, b]) => b - a)[0]?.[0] || 'N/A';
  }

  private getMostCommonAction(actionBreakdown: Record<string, number>): string {
    return Object.entries(actionBreakdown)
      .sort(([, a], [, b]) => b - a)[0]?.[0] || 'N/A';
  }

  private groupAuditData(logs: any[], groupBy: string): Record<string, any[]> {
    return logs.reduce((acc, log) => {
      let key: string;

      switch (groupBy) {
        case 'user':
          key = log.userId;
          break;
        case 'action':
          key = log.action;
          break;
        case 'resource':
          key = log.resource;
          break;
        case 'day':
          key = new Date(log.timestamp).toISOString().split('T')[0];
          break;
        case 'hour':
          key = new Date(log.timestamp).toISOString().split('T')[0] + 'T' + 
                new Date(log.timestamp).getHours().toString().padStart(2, '0');
          break;
        default:
          key = 'unknown';
      }

      if (!acc[key]) {
        acc[key] = [];
      }
      acc[key].push(log);

      return acc;
    }, {} as Record<string, any[]>);
  }

  private generateViolationsTrend(
    violations: any[], 
    dateRange: { start: Date; end: Date }
  ): Array<{ date: string; count: number; resolved: number }> {
    const trend: Record<string, { count: number; resolved: number }> = {};

    // Initialize all dates in range
    const currentDate = new Date(dateRange.start);
    while (currentDate <= dateRange.end) {
      const dateKey = currentDate.toISOString().split('T')[0];
      trend[dateKey] = { count: 0, resolved: 0 };
      currentDate.setDate(currentDate.getDate() + 1);
    }

    // Count violations by date
    violations.forEach(violation => {
      const dateKey = new Date(violation.detectedAt).toISOString().split('T')[0];
      if (trend[dateKey]) {
        trend[dateKey].count++;
        if (violation.resolvedAt) {
          trend[dateKey].resolved++;
        }
      }
    });

    return Object.entries(trend).map(([date, data]) => ({
      date,
      count: data.count,
      resolved: data.resolved,
    }));
  }

  private async getTopViolators(
    dateRange: { start: Date; end: Date }
  ): Promise<Array<{ userId: string; violationCount: number; lastViolation: Date }>> {
    try {
      const violations = await this.auditRepository.findComplianceViolations({ dateRange });
      
      // Get audit logs for these violations to find user IDs
      const auditLogIds = violations.map(v => v.auditLogId);
      const auditLogs = await this.auditRepository.findByQuery({
        dateRange,
      });

      const violationsByUser: Record<string, { count: number; lastViolation: Date }> = {};

      violations.forEach(violation => {
        const auditLog = auditLogs.find(log => log.id === violation.auditLogId);
        if (auditLog) {
          const userId = auditLog.userId;
          if (!violationsByUser[userId]) {
            violationsByUser[userId] = { count: 0, lastViolation: violation.detectedAt };
          }
          violationsByUser[userId].count++;
          if (violation.detectedAt > violationsByUser[userId].lastViolation) {
            violationsByUser[userId].lastViolation = violation.detectedAt;
          }
        }
      });

      return Object.entries(violationsByUser)
        .map(([userId, data]) => ({
          userId,
          violationCount: data.count,
          lastViolation: data.lastViolation,
        }))
        .sort((a, b) => b.violationCount - a.violationCount)
        .slice(0, 10); // Top 10 violators

    } catch (error) {
      this.logger.error('Failed to get top violators', error);
      return [];
    }
  }

  private generateUserTimeline(
    logs: any[], 
    dateRange: { start: Date; end: Date }
  ): Array<{ date: string; actions: number }> {
    const timeline: Record<string, number> = {};

    // Initialize all dates in range
    const currentDate = new Date(dateRange.start);
    while (currentDate <= dateRange.end) {
      const dateKey = currentDate.toISOString().split('T')[0];
      timeline[dateKey] = 0;
      currentDate.setDate(currentDate.getDate() + 1);
    }

    // Count actions by date
    logs.forEach(log => {
      const dateKey = new Date(log.timestamp).toISOString().split('T')[0];
      if (timeline[dateKey] !== undefined) {
        timeline[dateKey]++;
      }
    });

    return Object.entries(timeline).map(([date, actions]) => ({
      date,
      actions,
    }));
  }
}