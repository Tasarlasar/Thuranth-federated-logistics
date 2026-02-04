import { 
  Controller, 
  Post, 
  Get, 
  Body, 
  Query, 
  HttpStatus, 
  HttpException,
  Req,
  UseGuards
} from '@nestjs/common';
import { Request } from 'express';
import { AuditService, CreateAuditLogRequest, AuditContext } from '../services/audit.service';
import { AuditQuery, AuditAction } from '../../../packages/shared-types/src';

// Simple auth guard placeholder - would be replaced with proper JWT guard
class AuthGuard {
  canActivate(): boolean {
    return true; // Placeholder implementation
  }
}

export interface CreateAuditLogDto {
  action: AuditAction;
  resource: string;
  resourceId: string;
  details: {
    before?: any;
    after?: any;
    reason?: string;
    metadata?: any;
  };
}

export interface AuditQueryDto {
  userId?: string;
  action?: AuditAction[];
  resource?: string;
  resourceId?: string;
  startDate?: string;
  endDate?: string;
  ipAddress?: string;
  sessionId?: string;
  limit?: number;
}

@Controller('audit')
@UseGuards(AuthGuard)
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Post('log')
  async createAuditLog(
    @Body() createAuditLogDto: CreateAuditLogDto,
    @Req() request: Request
  ) {
    try {
      const context: AuditContext = {
        userId: request.headers['x-user-id'] as string || 'system',
        ipAddress: request.ip || request.connection.remoteAddress || 'unknown',
        userAgent: request.headers['user-agent'] || 'unknown',
        sessionId: request.headers['x-session-id'] as string,
        correlationId: request.headers['x-correlation-id'] as string,
        requestId: request.headers['x-request-id'] as string,
      };

      const auditLogRequest: CreateAuditLogRequest = {
        action: createAuditLogDto.action,
        resource: createAuditLogDto.resource,
        resourceId: createAuditLogDto.resourceId,
        details: createAuditLogDto.details,
        context,
      };

      const auditLog = await this.auditService.logAction(auditLogRequest);

      return {
        success: true,
        data: auditLog,
      };
    } catch (error) {
      throw new HttpException(
        {
          success: false,
          message: 'Failed to create audit log',
          error: error.message,
        },
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Post('decision')
  async logDecision(
    @Body() body: {
      decisionId: string;
      parcelId: string;
      vehicleId?: string;
      decision: 'APPROVE' | 'REJECT';
      constraints: any;
      rationale?: string;
    },
    @Req() request: Request
  ) {
    try {
      const context: AuditContext = {
        userId: request.headers['x-user-id'] as string || 'system',
        ipAddress: request.ip || request.connection.remoteAddress || 'unknown',
        userAgent: request.headers['user-agent'] || 'unknown',
        sessionId: request.headers['x-session-id'] as string,
        correlationId: request.headers['x-correlation-id'] as string,
        requestId: request.headers['x-request-id'] as string,
      };

      const auditLog = await this.auditService.logDecision(
        body.decisionId,
        body.parcelId,
        body.vehicleId || null,
        body.decision,
        body.constraints,
        context,
        body.rationale
      );

      return {
        success: true,
        data: auditLog,
      };
    } catch (error) {
      throw new HttpException(
        {
          success: false,
          message: 'Failed to log decision',
          error: error.message,
        },
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Post('user-action')
  async logUserAction(
    @Body() body: {
      action: AuditAction;
      resource: string;
      resourceId: string;
      before?: any;
      after?: any;
      reason?: string;
    },
    @Req() request: Request
  ) {
    try {
      const context: AuditContext = {
        userId: request.headers['x-user-id'] as string || 'system',
        ipAddress: request.ip || request.connection.remoteAddress || 'unknown',
        userAgent: request.headers['user-agent'] || 'unknown',
        sessionId: request.headers['x-session-id'] as string,
        correlationId: request.headers['x-correlation-id'] as string,
        requestId: request.headers['x-request-id'] as string,
      };

      const auditLog = await this.auditService.logUserAction(
        body.action,
        body.resource,
        body.resourceId,
        context,
        body.before,
        body.after,
        body.reason
      );

      return {
        success: true,
        data: auditLog,
      };
    } catch (error) {
      throw new HttpException(
        {
          success: false,
          message: 'Failed to log user action',
          error: error.message,
        },
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Get('logs')
  async queryAuditLogs(@Query() queryDto: AuditQueryDto) {
    try {
      const query: AuditQuery = {
        userId: queryDto.userId,
        action: queryDto.action,
        resource: queryDto.resource,
        resourceId: queryDto.resourceId,
        ipAddress: queryDto.ipAddress,
        sessionId: queryDto.sessionId,
      };

      if (queryDto.startDate && queryDto.endDate) {
        query.dateRange = {
          start: new Date(queryDto.startDate),
          end: new Date(queryDto.endDate),
        };
      }

      const logs = await this.auditService.queryAuditLogs(query);

      return {
        success: true,
        data: logs,
        count: logs.length,
      };
    } catch (error) {
      throw new HttpException(
        {
          success: false,
          message: 'Failed to query audit logs',
          error: error.message,
        },
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Get('statistics')
  async getAuditStatistics(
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

      const statistics = await this.auditService.getAuditStatistics(dateRange);

      return {
        success: true,
        data: statistics,
      };
    } catch (error) {
      throw new HttpException(
        {
          success: false,
          message: 'Failed to get audit statistics',
          error: error.message,
        },
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }
}