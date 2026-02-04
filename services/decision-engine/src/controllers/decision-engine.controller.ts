import { Controller, Post, Body, Get, Patch, Logger, HttpException, HttpStatus } from '@nestjs/common';
import {
  ConsolidationRequest,
  ConsolidationDecision,
  Vehicle,
  Parcel,
  ApiResponse,
} from '@thuranth/shared-types';
import { DecisionEngineService, DecisionEngineConfig } from '../services/decision-engine.service';

export interface EvaluateConsolidationDto {
  request: ConsolidationRequest;
  parcel: Parcel;
  candidateVehicles: Vehicle[];
}

export interface UpdateConfigurationDto {
  configuration: Partial<DecisionEngineConfig>;
}

export interface SetShadowModeDto {
  enabled: boolean;
}

@Controller('decision-engine')
export class DecisionEngineController {
  private readonly logger = new Logger(DecisionEngineController.name);

  constructor(private readonly decisionEngineService: DecisionEngineService) {}

  /**
   * Evaluates a consolidation request and returns a decision
   * POST /decision-engine/evaluate
   */
  @Post('evaluate')
  async evaluateConsolidation(
    @Body() dto: EvaluateConsolidationDto
  ): Promise<ApiResponse<ConsolidationDecision>> {
    try {
      this.logger.log(`Received consolidation evaluation request for parcel ${dto.request.parcelId}`);

      // Validate input
      this.validateEvaluationRequest(dto);

      const decision = await this.decisionEngineService.evaluateConsolidationRequest(
        dto.request,
        dto.parcel,
        dto.candidateVehicles
      );

      this.logger.log(
        `Consolidation evaluation completed for parcel ${dto.request.parcelId}: ${decision.decision}`
      );

      return {
        success: true,
        data: decision,
        timestamp: new Date(),
      };
    } catch (error) {
      this.logger.error(`Error evaluating consolidation: ${error.message}`, error.stack);
      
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
   * Gets current decision engine configuration
   * GET /decision-engine/configuration
   */
  @Get('configuration')
  getConfiguration(): ApiResponse<DecisionEngineConfig> {
    try {
      const configuration = this.decisionEngineService.getConfiguration();

      return {
        success: true,
        data: configuration,
        timestamp: new Date(),
      };
    } catch (error) {
      this.logger.error(`Error getting configuration: ${error.message}`, error.stack);
      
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
   * Updates decision engine configuration
   * PATCH /decision-engine/configuration
   */
  @Patch('configuration')
  updateConfiguration(
    @Body() dto: UpdateConfigurationDto
  ): ApiResponse<{ message: string }> {
    try {
      this.logger.log('Updating decision engine configuration');

      this.decisionEngineService.updateConfiguration(dto.configuration);

      return {
        success: true,
        data: { message: 'Configuration updated successfully' },
        timestamp: new Date(),
      };
    } catch (error) {
      this.logger.error(`Error updating configuration: ${error.message}`, error.stack);
      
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
   * Sets shadow mode status
   * PATCH /decision-engine/shadow-mode
   */
  @Patch('shadow-mode')
  setShadowMode(@Body() dto: SetShadowModeDto): ApiResponse<{ shadowMode: boolean }> {
    try {
      this.logger.log(`Setting shadow mode to: ${dto.enabled}`);

      this.decisionEngineService.setShadowMode(dto.enabled);

      return {
        success: true,
        data: { shadowMode: dto.enabled },
        timestamp: new Date(),
      };
    } catch (error) {
      this.logger.error(`Error setting shadow mode: ${error.message}`, error.stack);
      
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
   * Gets shadow mode status
   * GET /decision-engine/shadow-mode
   */
  @Get('shadow-mode')
  getShadowMode(): ApiResponse<{ shadowMode: boolean }> {
    try {
      const shadowMode = this.decisionEngineService.isShadowModeEnabled();

      return {
        success: true,
        data: { shadowMode },
        timestamp: new Date(),
      };
    } catch (error) {
      this.logger.error(`Error getting shadow mode: ${error.message}`, error.stack);
      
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
   * Health check endpoint
   * GET /decision-engine/health
   */
  @Get('health')
  healthCheck(): ApiResponse<{ status: string; timestamp: Date }> {
    return {
      success: true,
      data: {
        status: 'healthy',
        timestamp: new Date(),
      },
      timestamp: new Date(),
    };
  }

  /**
   * Validates the consolidation evaluation request
   */
  private validateEvaluationRequest(dto: EvaluateConsolidationDto): void {
    if (!dto.request) {
      throw new Error('Consolidation request is required');
    }

    if (!dto.parcel) {
      throw new Error('Parcel information is required');
    }

    if (!dto.candidateVehicles || dto.candidateVehicles.length === 0) {
      throw new Error('At least one candidate vehicle is required');
    }

    if (!dto.request.parcelId) {
      throw new Error('Parcel ID is required in the request');
    }

    if (!dto.parcel.id || dto.parcel.id !== dto.request.parcelId) {
      throw new Error('Parcel ID mismatch between request and parcel data');
    }

    // Validate parcel has required location data
    if (!dto.parcel.pickupLocation?.coordinates || !dto.parcel.deliveryLocation?.coordinates) {
      throw new Error('Parcel pickup and delivery locations with coordinates are required');
    }

    // Validate vehicles have required data
    for (const vehicle of dto.candidateVehicles) {
      if (!vehicle.id) {
        throw new Error('Vehicle ID is required');
      }
      
      if (!vehicle.currentLocation) {
        throw new Error(`Vehicle ${vehicle.id} is missing current location`);
      }
      
      if (!vehicle.capacity) {
        throw new Error(`Vehicle ${vehicle.id} is missing capacity information`);
      }
    }
  }
}