import { 
  Controller, 
  Get, 
  Post, 
  Put,
  Body, 
  Param, 
  Query, 
  HttpStatus, 
  HttpException,
  UseGuards
} from '@nestjs/common';
import { ComplianceService, ComplianceRule } from '../services/compliance.service';
import { ViolationType, ViolationSeverity } from '../../../packages/shared-types/src';

// Simple auth guard placeholder - would be replaced with proper JWT guard
class AuthGuard {
  canActivate(): boolean {
    return true; // Placeholder implementation
  }
}

export interface ComplianceQueryDto {
  type?: ViolationType[];
  severity?: ViolationSeverity[];
  resolved?: boolean | string;
  startDate?: string;
  endDate?: string;
}

export interface ResolveViolationDto {
  resolution: string;
  resolvedBy: string;
}

@Controller('compliance')
@UseGuards(AuthGuard)
export class ComplianceController {
  constructor(private readonly complianceService: ComplianceService) {}

  @Get('violations')
  async getViolations(@Query() queryDto: ComplianceQueryDto) {
    try {
      const filters: any = {};

      if (queryDto.type) {
        filters.type = Array.isArray(queryDto.type) ? queryDto.type : [queryDto.type];
      }

      if (queryDto.severity) {
        filters.severity = Array.isArray(queryDto.severity) ? queryDto.severity : [queryDto.severity];
      }

      if (queryDto.resolved !== undefined) {
        filters.resolved = queryDto.resolved === true || queryDto.resolved === 'true';
      }

      if (queryDto.startDate && queryDto.endDate) {
        filters.dateRange = {
          start: new Date(queryDto.startDate),
          end: new Date(queryDto.endDate),
        };
      }

      const violations = await this.complianceService.getViolations(filters);

      return {
        success: true,
        data: violations,
        count: violations.length,
      };
    } catch (error) {
      throw new HttpException(
        {
          success: false,
          message: 'Failed to get compliance violations',
          error: error.message,
        },
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Put('violations/:id/resolve')
  async resolveViolation(
    @Param('id') violationId: string,
    @Body() resolveDto: ResolveViolationDto
  ) {
    try {
      const violation = await this.complianceService.resolveViolation(
        violationId,
        resolveDto.resolution,
        resolveDto.resolvedBy
      );

      if (!violation) {
        throw new HttpException(
          {
            success: false,
            message: 'Compliance violation not found',
          },
          HttpStatus.NOT_FOUND
        );
      }

      return {
        success: true,
        data: violation,
      };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }

      throw new HttpException(
        {
          success: false,
          message: 'Failed to resolve compliance violation',
          error: error.message,
        },
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Get('rules')
  async getComplianceRules() {
    try {
      const rules = this.complianceService.getComplianceRules();

      return {
        success: true,
        data: rules,
        count: rules.length,
      };
    } catch (error) {
      throw new HttpException(
        {
          success: false,
          message: 'Failed to get compliance rules',
          error: error.message,
        },
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Post('rules')
  async addComplianceRule(@Body() rule: ComplianceRule) {
    try {
      this.complianceService.addComplianceRule(rule);

      return {
        success: true,
        message: 'Compliance rule added successfully',
      };
    } catch (error) {
      throw new HttpException(
        {
          success: false,
          message: 'Failed to add compliance rule',
          error: error.message,
        },
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Get('violations/summary')
  async getViolationsSummary(
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string
  ) {
    try {
      let dateRange: { start: Date; end: Date } | undefined;

      if (startDate && endDate) {
        dateRange = {
          start: new Date(startDate),
          end: new Date(endDate),
        };
      }

      const violations = await this.complianceService.getViolations({ dateRange });

      // Calculate summary statistics
      const summary = {
        total: violations.length,
        resolved: violations.filter(v => v.resolvedAt).length,
        unresolved: violations.filter(v => !v.resolvedAt).length,
        bySeverity: {
          CRITICAL: violations.filter(v => v.severity === 'CRITICAL').length,
          HIGH: violations.filter(v => v.severity === 'HIGH').length,
          MEDIUM: violations.filter(v => v.severity === 'MEDIUM').length,
          LOW: violations.filter(v => v.severity === 'LOW').length,
        },
        byType: violations.reduce((acc, v) => {
          acc[v.type] = (acc[v.type] || 0) + 1;
          return acc;
        }, {} as Record<ViolationType, number>),
      };

      return {
        success: true,
        data: summary,
      };
    } catch (error) {
      throw new HttpException(
        {
          success: false,
          message: 'Failed to get violations summary',
          error: error.message,
        },
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }
}