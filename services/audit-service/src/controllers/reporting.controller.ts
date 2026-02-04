import { 
  Controller, 
  Get, 
  Post, 
  Body, 
  Query, 
  Param,
  HttpStatus, 
  HttpException,
  Res,
  UseGuards
} from '@nestjs/common';
import { Response } from 'express';
import { ReportingService, AuditReportParameters, ReportFormat } from '../services/reporting.service';

// Simple auth guard placeholder - would be replaced with proper JWT guard
class AuthGuard {
  canActivate(): boolean {
    return true; // Placeholder implementation
  }
}

export interface GenerateReportDto {
  startDate: string;
  endDate: string;
  filters?: {
    userId?: string;
    action?: string[];
    resource?: string;
    resourceId?: string;
  };
  includeViolations?: boolean;
  includeStatistics?: boolean;
  groupBy?: 'user' | 'action' | 'resource' | 'day' | 'hour';
  format?: ReportFormat;
}

@Controller('reports')
@UseGuards(AuthGuard)
export class ReportingController {
  constructor(private readonly reportingService: ReportingService) {}

  @Post('audit')
  async generateAuditReport(
    @Body() generateReportDto: GenerateReportDto,
    @Query('generatedBy') generatedBy: string = 'system'
  ) {
    try {
      const parameters: AuditReportParameters = {
        dateRange: {
          start: new Date(generateReportDto.startDate),
          end: new Date(generateReportDto.endDate),
        },
        filters: generateReportDto.filters,
        includeViolations: generateReportDto.includeViolations || false,
        includeStatistics: generateReportDto.includeStatistics || true,
        groupBy: generateReportDto.groupBy,
      };

      const report = await this.reportingService.generateAuditReport(
        parameters,
        generatedBy,
        generateReportDto.format || 'JSON'
      );

      return {
        success: true,
        data: report,
      };
    } catch (error) {
      throw new HttpException(
        {
          success: false,
          message: 'Failed to generate audit report',
          error: error.message,
        },
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Get('compliance')
  async generateComplianceReport(
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
    @Query('generatedBy') generatedBy: string = 'system'
  ) {
    try {
      if (!startDate || !endDate) {
        throw new HttpException(
          {
            success: false,
            message: 'Start date and end date are required',
          },
          HttpStatus.BAD_REQUEST
        );
      }

      const dateRange = {
        start: new Date(startDate),
        end: new Date(endDate),
      };

      const report = await this.reportingService.generateComplianceReport(
        dateRange,
        generatedBy
      );

      return {
        success: true,
        data: report,
      };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }

      throw new HttpException(
        {
          success: false,
          message: 'Failed to generate compliance report',
          error: error.message,
        },
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Get('user-activity/:userId')
  async generateUserActivityReport(
    @Param('userId') userId: string,
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string
  ) {
    try {
      if (!startDate || !endDate) {
        throw new HttpException(
          {
            success: false,
            message: 'Start date and end date are required',
          },
          HttpStatus.BAD_REQUEST
        );
      }

      const dateRange = {
        start: new Date(startDate),
        end: new Date(endDate),
      };

      const report = await this.reportingService.generateUserActivityReport(
        userId,
        dateRange
      );

      return {
        success: true,
        data: report,
      };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }

      throw new HttpException(
        {
          success: false,
          message: 'Failed to generate user activity report',
          error: error.message,
        },
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Post('audit/export/csv')
  async exportAuditReportToCSV(
    @Body() generateReportDto: GenerateReportDto,
    @Query('generatedBy') generatedBy: string = 'system',
    @Res() res: Response
  ) {
    try {
      const parameters: AuditReportParameters = {
        dateRange: {
          start: new Date(generateReportDto.startDate),
          end: new Date(generateReportDto.endDate),
        },
        filters: generateReportDto.filters,
        includeViolations: generateReportDto.includeViolations || false,
        includeStatistics: generateReportDto.includeStatistics || false,
        groupBy: generateReportDto.groupBy,
      };

      const report = await this.reportingService.generateAuditReport(
        parameters,
        generatedBy,
        'CSV'
      );

      const csvContent = await this.reportingService.exportReportToCSV(report);

      const filename = `audit-report-${generateReportDto.startDate}-to-${generateReportDto.endDate}.csv`;

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(csvContent);

    } catch (error) {
      throw new HttpException(
        {
          success: false,
          message: 'Failed to export audit report to CSV',
          error: error.message,
        },
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Get('dashboard/summary')
  async getDashboardSummary(
    @Query('days') days: string = '30'
  ) {
    try {
      const daysCount = parseInt(days);
      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - daysCount);

      const dateRange = { start: startDate, end: endDate };

      // Generate both audit and compliance reports for dashboard
      const [auditReport, complianceReport] = await Promise.all([
        this.reportingService.generateAuditReport(
          {
            dateRange,
            includeStatistics: true,
            includeViolations: false,
          },
          'dashboard',
          'JSON'
        ),
        this.reportingService.generateComplianceReport(dateRange, 'dashboard'),
      ]);

      const summary = {
        period: {
          days: daysCount,
          startDate: startDate.toISOString(),
          endDate: endDate.toISOString(),
        },
        audit: {
          totalLogs: auditReport.data.statistics.totalLogs,
          actionBreakdown: auditReport.data.statistics.actionBreakdown,
          mostActiveUser: auditReport.data.summary.mostActiveUser,
          mostCommonAction: auditReport.data.summary.mostCommonAction,
        },
        compliance: {
          totalViolations: complianceReport.summary.totalViolations,
          unresolvedViolations: complianceReport.summary.unresolvedViolations,
          averageResolutionTime: complianceReport.summary.averageResolutionTime,
          violationsByType: complianceReport.violationsByType,
          violationsBySeverity: complianceReport.violationsBySeverity,
        },
        trends: {
          violations: complianceReport.violationsTrend,
        },
      };

      return {
        success: true,
        data: summary,
      };
    } catch (error) {
      throw new HttpException(
        {
          success: false,
          message: 'Failed to get dashboard summary',
          error: error.message,
        },
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Get('templates')
  async getReportTemplates() {
    try {
      const templates = [
        {
          id: 'daily-activity',
          name: 'Daily Activity Report',
          description: 'Daily summary of user activities and system events',
          parameters: {
            dateRange: 'last-24-hours',
            includeStatistics: true,
            groupBy: 'hour',
          },
        },
        {
          id: 'weekly-compliance',
          name: 'Weekly Compliance Report',
          description: 'Weekly compliance violations and resolution status',
          parameters: {
            dateRange: 'last-7-days',
            includeViolations: true,
            includeStatistics: true,
          },
        },
        {
          id: 'monthly-audit',
          name: 'Monthly Audit Report',
          description: 'Comprehensive monthly audit log analysis',
          parameters: {
            dateRange: 'last-30-days',
            includeStatistics: true,
            includeViolations: true,
            groupBy: 'day',
          },
        },
        {
          id: 'user-activity',
          name: 'User Activity Report',
          description: 'Individual user activity analysis',
          parameters: {
            dateRange: 'custom',
            groupBy: 'day',
            filters: {
              userId: 'required',
            },
          },
        },
        {
          id: 'security-incidents',
          name: 'Security Incidents Report',
          description: 'Security-related violations and incidents',
          parameters: {
            dateRange: 'custom',
            includeViolations: true,
            filters: {
              violationType: ['UNAUTHORIZED_ACCESS', 'SECURITY_INCIDENT'],
            },
          },
        },
      ];

      return {
        success: true,
        data: templates,
      };
    } catch (error) {
      throw new HttpException(
        {
          success: false,
          message: 'Failed to get report templates',
          error: error.message,
        },
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }
}