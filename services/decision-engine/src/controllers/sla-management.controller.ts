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
  Logger,
} from '@nestjs/common';
import {
  ApiResponse,
  Vehicle,
  Parcel,
  RouteInfo,
} from '@thuranth/shared-types';
import {
  SLASafetyService,
  SLAComplianceResult,
  RouteDeviationAnalysis,
  SLARiskAssessment,
} from '../services/sla-safety.service';
import {
  SLARiskMonitoringService,
  SLAPerformanceMetrics,
  DispatcherAlert,
  MitigationSuggestion,
} from '../services/sla-risk-monitoring.service';

@Controller('sla-management')
export class SLAManagementController {
  private readonly logger = new Logger(SLAManagementController.name);

  constructor(
    private slaSafetyService: SLASafetyService,
    private slaRiskMonitoringService: SLARiskMonitoringService
  ) {}

  /**
   * Checks SLA compliance for a vehicle-parcel combination
   * POST /sla-management/check-compliance
   */
  @Post('check-compliance')
  async checkSLACompliance(
    @Body() request: {
      vehicle: Vehicle;
      parcel: Parcel;
      proposedRoute?: RouteInfo;
    }
  ): Promise<ApiResponse<SLAComplianceResult>> {
    try {
      this.logger.log(`Checking SLA compliance for parcel ${request.parcel.id} with vehicle ${request.vehicle.id}`);

      const result = await this.slaSafetyService.checkSLACompliance(
        request.vehicle,
        request.parcel,
        request.proposedRoute
      );

      return {
        success: true,
        data: result,
        timestamp: new Date(),
      };
    } catch (error) {
      this.logger.error(`Error checking SLA compliance: ${error.message}`, error.stack);
      throw new HttpException(
        {
          success: false,
          error: error.message,
          timestamp: new Date(),
        },
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * Analyzes route deviation impact on SLA
   * POST /sla-management/analyze-route-deviation
   */
  @Post('analyze-route-deviation')
  async analyzeRouteDeviationImpact(
    @Body() request: {
      vehicle: Vehicle;
      parcel: Parcel;
      originalRoute: RouteInfo;
      modifiedRoute: RouteInfo;
    }
  ): Promise<ApiResponse<RouteDeviationAnalysis>> {
    try {
      this.logger.log(`Analyzing route deviation impact for vehicle ${request.vehicle.id}`);

      const analysis = await this.slaSafetyService.analyzeRouteDeviationImpact(
        request.vehicle,
        request.parcel,
        request.originalRoute,
        request.modifiedRoute
      );

      return {
        success: true,
        data: analysis,
        timestamp: new Date(),
      };
    } catch (error) {
      this.logger.error(`Error analyzing route deviation: ${error.message}`, error.stack);
      throw new HttpException(
        {
          success: false,
          error: error.message,
          timestamp: new Date(),
        },
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * Maintains safety buffer for a vehicle route
   * POST /sla-management/maintain-safety-buffer
   */
  @Post('maintain-safety-buffer')
  async maintainSafetyBuffer(
    @Body() request: {
      vehicle: Vehicle;
      parcels: Parcel[];
      currentRoute: RouteInfo;
    }
  ): Promise<ApiResponse<RouteInfo>> {
    try {
      this.logger.log(`Maintaining safety buffer for vehicle ${request.vehicle.id}`);

      const optimizedRoute = await this.slaSafetyService.maintainSafetyBuffer(
        request.vehicle,
        request.parcels,
        request.currentRoute
      );

      return {
        success: true,
        data: optimizedRoute,
        timestamp: new Date(),
      };
    } catch (error) {
      this.logger.error(`Error maintaining safety buffer: ${error.message}`, error.stack);
      throw new HttpException(
        {
          success: false,
          error: error.message,
          timestamp: new Date(),
        },
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * Assesses SLA risk for a vehicle
   * POST /sla-management/assess-risk
   */
  @Post('assess-risk')
  async assessSLARisk(
    @Body() request: {
      vehicle: Vehicle;
      parcels: Parcel[];
      currentRoute: RouteInfo;
    }
  ): Promise<ApiResponse<SLARiskAssessment[]>> {
    try {
      this.logger.log(`Assessing SLA risk for vehicle ${request.vehicle.id}`);

      const assessments = await this.slaSafetyService.assessSLARisk(
        request.vehicle,
        request.parcels,
        request.currentRoute
      );

      return {
        success: true,
        data: assessments,
        timestamp: new Date(),
      };
    } catch (error) {
      this.logger.error(`Error assessing SLA risk: ${error.message}`, error.stack);
      throw new HttpException(
        {
          success: false,
          error: error.message,
          timestamp: new Date(),
        },
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * Monitors SLA risks for active vehicles
   * POST /sla-management/monitor-vehicles
   */
  @Post('monitor-vehicles')
  async monitorActiveVehicles(
    @Body() request: { vehicles: Vehicle[] }
  ): Promise<ApiResponse<SLARiskAssessment[]>> {
    try {
      this.logger.log(`Monitoring SLA risks for ${request.vehicles.length} vehicles`);

      const assessments = await this.slaRiskMonitoringService.monitorActiveVehicles(request.vehicles);

      return {
        success: true,
        data: assessments,
        timestamp: new Date(),
      };
    } catch (error) {
      this.logger.error(`Error monitoring vehicles: ${error.message}`, error.stack);
      throw new HttpException(
        {
          success: false,
          error: error.message,
          timestamp: new Date(),
        },
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * Creates a dispatcher alert for SLA risk
   * POST /sla-management/create-alert
   */
  @Post('create-alert')
  async createDispatcherAlert(
    @Body() request: {
      riskAssessment: SLARiskAssessment;
      vehicle: Vehicle;
      parcel: Parcel;
    }
  ): Promise<ApiResponse<DispatcherAlert>> {
    try {
      this.logger.log(`Creating dispatcher alert for parcel ${request.parcel.id}`);

      const alert = await this.slaRiskMonitoringService.createDispatcherAlert(
        request.riskAssessment,
        request.vehicle,
        request.parcel
      );

      return {
        success: true,
        data: alert,
        timestamp: new Date(),
      };
    } catch (error) {
      this.logger.error(`Error creating dispatcher alert: ${error.message}`, error.stack);
      throw new HttpException(
        {
          success: false,
          error: error.message,
          timestamp: new Date(),
        },
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * Generates mitigation suggestions for SLA risk
   * POST /sla-management/mitigation-suggestions
   */
  @Post('mitigation-suggestions')
  async generateMitigationSuggestions(
    @Body() request: {
      riskAssessment: SLARiskAssessment;
      vehicle: Vehicle;
      parcel: Parcel;
    }
  ): Promise<ApiResponse<MitigationSuggestion[]>> {
    try {
      this.logger.log(`Generating mitigation suggestions for parcel ${request.parcel.id}`);

      const suggestions = await this.slaRiskMonitoringService.generateMitigationSuggestions(
        request.riskAssessment,
        request.vehicle,
        request.parcel
      );

      return {
        success: true,
        data: suggestions,
        timestamp: new Date(),
      };
    } catch (error) {
      this.logger.error(`Error generating mitigation suggestions: ${error.message}`, error.stack);
      throw new HttpException(
        {
          success: false,
          error: error.message,
          timestamp: new Date(),
        },
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * Tracks SLA performance for a vehicle
   * GET /sla-management/performance/:vehicleId
   */
  @Get('performance/:vehicleId')
  async trackSLAPerformance(
    @Param('vehicleId') vehicleId: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string
  ): Promise<ApiResponse<SLAPerformanceMetrics>> {
    try {
      this.logger.log(`Tracking SLA performance for vehicle ${vehicleId}`);

      const timeWindow = {
        start: startDate ? new Date(startDate) : new Date(Date.now() - 24 * 60 * 60 * 1000),
        end: endDate ? new Date(endDate) : new Date(),
      };

      const metrics = await this.slaRiskMonitoringService.trackSLAPerformance(vehicleId, timeWindow);

      return {
        success: true,
        data: metrics,
        timestamp: new Date(),
      };
    } catch (error) {
      this.logger.error(`Error tracking SLA performance: ${error.message}`, error.stack);
      throw new HttpException(
        {
          success: false,
          error: error.message,
          timestamp: new Date(),
        },
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * Gets SLA performance trends for a vehicle
   * GET /sla-management/performance-trends/:vehicleId
   */
  @Get('performance-trends/:vehicleId')
  async getSLAPerformanceTrends(
    @Param('vehicleId') vehicleId: string,
    @Query('days') days?: number
  ): Promise<ApiResponse<SLAPerformanceMetrics[]>> {
    try {
      this.logger.log(`Getting SLA performance trends for vehicle ${vehicleId}`);

      const trends = await this.slaRiskMonitoringService.getSLAPerformanceTrends(
        vehicleId,
        days || 30
      );

      return {
        success: true,
        data: trends,
        timestamp: new Date(),
      };
    } catch (error) {
      this.logger.error(`Error getting SLA performance trends: ${error.message}`, error.stack);
      throw new HttpException(
        {
          success: false,
          error: error.message,
          timestamp: new Date(),
        },
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * Gets active alerts for a dispatcher
   * GET /sla-management/alerts/:dispatcherId
   */
  @Get('alerts/:dispatcherId')
  async getActiveAlerts(
    @Param('dispatcherId') dispatcherId: string
  ): Promise<ApiResponse<DispatcherAlert[]>> {
    try {
      this.logger.log(`Getting active alerts for dispatcher ${dispatcherId}`);

      const alerts = this.slaRiskMonitoringService.getActiveAlerts(dispatcherId);

      return {
        success: true,
        data: alerts,
        timestamp: new Date(),
      };
    } catch (error) {
      this.logger.error(`Error getting active alerts: ${error.message}`, error.stack);
      throw new HttpException(
        {
          success: false,
          error: error.message,
          timestamp: new Date(),
        },
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * Acknowledges a dispatcher alert
   * PUT /sla-management/alerts/:alertId/acknowledge
   */
  @Put('alerts/:alertId/acknowledge')
  async acknowledgeAlert(
    @Param('alertId') alertId: string,
    @Body() request: { dispatcherId: string }
  ): Promise<ApiResponse<void>> {
    try {
      this.logger.log(`Acknowledging alert ${alertId} by dispatcher ${request.dispatcherId}`);

      await this.slaRiskMonitoringService.acknowledgeAlert(alertId, request.dispatcherId);

      return {
        success: true,
        timestamp: new Date(),
      };
    } catch (error) {
      this.logger.error(`Error acknowledging alert: ${error.message}`, error.stack);
      throw new HttpException(
        {
          success: false,
          error: error.message,
          timestamp: new Date(),
        },
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * Resolves a dispatcher alert
   * PUT /sla-management/alerts/:alertId/resolve
   */
  @Put('alerts/:alertId/resolve')
  async resolveAlert(
    @Param('alertId') alertId: string,
    @Body() request: { dispatcherId: string; resolution: string }
  ): Promise<ApiResponse<void>> {
    try {
      this.logger.log(`Resolving alert ${alertId} by dispatcher ${request.dispatcherId}`);

      await this.slaRiskMonitoringService.resolveAlert(
        alertId,
        request.dispatcherId,
        request.resolution
      );

      return {
        success: true,
        timestamp: new Date(),
      };
    } catch (error) {
      this.logger.error(`Error resolving alert: ${error.message}`, error.stack);
      throw new HttpException(
        {
          success: false,
          error: error.message,
          timestamp: new Date(),
        },
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * Updates SLA safety service configuration
   * PUT /sla-management/config/safety
   */
  @Put('config/safety')
  async updateSLASafetyConfig(
    @Body() config: any
  ): Promise<ApiResponse<void>> {
    try {
      this.logger.log('Updating SLA safety service configuration');

      this.slaSafetyService.updateConfiguration(config);

      return {
        success: true,
        timestamp: new Date(),
      };
    } catch (error) {
      this.logger.error(`Error updating SLA safety config: ${error.message}`, error.stack);
      throw new HttpException(
        {
          success: false,
          error: error.message,
          timestamp: new Date(),
        },
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * Gets current SLA safety service configuration
   * GET /sla-management/config/safety
   */
  @Get('config/safety')
  async getSLASafetyConfig(): Promise<ApiResponse<any>> {
    try {
      const config = this.slaSafetyService.getConfiguration();

      return {
        success: true,
        data: config,
        timestamp: new Date(),
      };
    } catch (error) {
      this.logger.error(`Error getting SLA safety config: ${error.message}`, error.stack);
      throw new HttpException(
        {
          success: false,
          error: error.message,
          timestamp: new Date(),
        },
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }
}