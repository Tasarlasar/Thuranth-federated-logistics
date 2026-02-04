import { Controller, Post, Get, Body, Param, Query, Logger } from '@nestjs/common';
import { CapacityTrackingService, CapacityUpdate, CapacityAuditLog, VehicleEligibilityStatus } from '../services/capacity-tracking.service';
import { Vehicle, Parcel } from '@thuranth/shared-types';

export interface UpdateCapacityRequest {
  vehicleId: string;
  capacityChange: {
    weightDelta: number;
    volumeDelta: number;
  };
  reason: 'PARCEL_PICKUP' | 'PARCEL_DELIVERY' | 'MANUAL_ADJUSTMENT' | 'ROUTE_CHANGE';
  parcelId?: string;
  updatedBy: string;
}

export interface ParcelPickupRequest {
  vehicleId: string;
  parcel: Parcel;
  updatedBy: string;
}

export interface ParcelDeliveryRequest {
  vehicleId: string;
  parcel: Parcel;
  updatedBy: string;
}

export interface ManualAdjustmentRequest {
  vehicleId: string;
  weightDelta: number;
  volumeDelta: number;
  updatedBy: string;
  reason?: string;
}

@Controller('capacity-tracking')
export class CapacityTrackingController {
  private readonly logger = new Logger(CapacityTrackingController.name);

  constructor(private readonly capacityTrackingService: CapacityTrackingService) {}

  /**
   * Updates vehicle capacity with the provided changes
   * POST /capacity-tracking/update
   */
  @Post('update')
  async updateCapacity(@Body() request: UpdateCapacityRequest): Promise<CapacityAuditLog> {
    this.logger.log(`Updating capacity for vehicle ${request.vehicleId}: ${request.reason}`);

    const update: CapacityUpdate = {
      vehicleId: request.vehicleId,
      capacityChange: request.capacityChange,
      reason: request.reason,
      parcelId: request.parcelId,
      timestamp: new Date(),
      updatedBy: request.updatedBy
    };

    return this.capacityTrackingService.updateVehicleCapacity(request.vehicleId, update);
  }

  /**
   * Records parcel pickup and updates vehicle capacity
   * POST /capacity-tracking/pickup
   */
  @Post('pickup')
  async recordPickup(@Body() request: ParcelPickupRequest): Promise<CapacityAuditLog> {
    this.logger.log(`Recording parcel pickup for vehicle ${request.vehicleId}, parcel ${request.parcel.id}`);

    return this.capacityTrackingService.recordParcelPickup(
      request.vehicleId,
      request.parcel,
      request.updatedBy
    );
  }

  /**
   * Records parcel delivery and updates vehicle capacity
   * POST /capacity-tracking/delivery
   */
  @Post('delivery')
  async recordDelivery(@Body() request: ParcelDeliveryRequest): Promise<CapacityAuditLog> {
    this.logger.log(`Recording parcel delivery for vehicle ${request.vehicleId}, parcel ${request.parcel.id}`);

    return this.capacityTrackingService.recordParcelDelivery(
      request.vehicleId,
      request.parcel,
      request.updatedBy
    );
  }

  /**
   * Makes manual capacity adjustment
   * POST /capacity-tracking/adjust
   */
  @Post('adjust')
  async adjustCapacity(@Body() request: ManualAdjustmentRequest): Promise<CapacityAuditLog> {
    this.logger.log(`Manual capacity adjustment for vehicle ${request.vehicleId} by ${request.updatedBy}`);

    return this.capacityTrackingService.adjustCapacity(
      request.vehicleId,
      request.weightDelta,
      request.volumeDelta,
      request.updatedBy,
      request.reason
    );
  }

  /**
   * Gets vehicle eligibility status
   * GET /capacity-tracking/eligibility/:vehicleId
   */
  @Get('eligibility/:vehicleId')
  async getEligibilityStatus(@Param('vehicleId') vehicleId: string): Promise<VehicleEligibilityStatus | null> {
    this.logger.log(`Getting eligibility status for vehicle ${vehicleId}`);

    return this.capacityTrackingService.getVehicleEligibilityStatus(vehicleId);
  }

  /**
   * Gets all eligible vehicles for consolidation
   * GET /capacity-tracking/eligible-vehicles
   */
  @Get('eligible-vehicles')
  async getEligibleVehicles(@Query('region') region?: string): Promise<VehicleEligibilityStatus[]> {
    this.logger.log(`Getting eligible vehicles${region ? ` in region ${region}` : ''}`);

    return this.capacityTrackingService.getEligibleVehicles(region);
  }

  /**
   * Gets capacity audit logs for a vehicle
   * GET /capacity-tracking/audit/:vehicleId
   */
  @Get('audit/:vehicleId')
  async getAuditLogs(
    @Param('vehicleId') vehicleId: string,
    @Query('limit') limit?: string
  ): Promise<CapacityAuditLog[]> {
    const limitNumber = limit ? parseInt(limit, 10) : 50;
    this.logger.log(`Getting audit logs for vehicle ${vehicleId} (limit: ${limitNumber})`);

    return this.capacityTrackingService.getVehicleAuditLogs(vehicleId, limitNumber);
  }

  /**
   * Health check endpoint
   * GET /capacity-tracking/health
   */
  @Get('health')
  async healthCheck(): Promise<{ status: string; timestamp: string }> {
    return {
      status: 'healthy',
      timestamp: new Date().toISOString()
    };
  }
}