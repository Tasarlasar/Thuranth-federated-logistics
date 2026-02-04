import { Injectable, Logger } from '@nestjs/common';
import { Vehicle, VehicleCapacity, Parcel } from '@thuranth/shared-types';
import { VehicleTypeProfileManager } from '../constraints/vehicle-type-profiles';
import * as Redis from 'redis';

export interface CapacityUpdate {
  vehicleId: string;
  capacityChange: {
    weightDelta: number; // positive for added weight, negative for removed
    volumeDelta: number; // positive for added volume, negative for removed
  };
  reason: 'PARCEL_PICKUP' | 'PARCEL_DELIVERY' | 'MANUAL_ADJUSTMENT' | 'ROUTE_CHANGE';
  parcelId?: string;
  timestamp: Date;
  updatedBy: string;
}

export interface CapacityAuditLog {
  id: string;
  vehicleId: string;
  previousCapacity: VehicleCapacity;
  newCapacity: VehicleCapacity;
  update: CapacityUpdate;
  eligibilityImpact: {
    wasEligible: boolean;
    isEligible: boolean;
    affectedParcels: string[];
  };
}

export interface VehicleEligibilityStatus {
  vehicleId: string;
  isEligible: boolean;
  availableCapacity: {
    weight: number;
    volume: number;
  };
  constraints: {
    maxWeight: number;
    maxVolume: number;
    capacityBuffer: number;
  };
  lastUpdated: Date;
}

@Injectable()
export class CapacityTrackingService {
  private readonly logger = new Logger(CapacityTrackingService.name);
  private redisClient: Redis.RedisClientType;
  private readonly CAPACITY_KEY_PREFIX = 'vehicle_capacity:';
  private readonly ELIGIBILITY_KEY_PREFIX = 'vehicle_eligibility:';
  private readonly AUDIT_LOG_KEY_PREFIX = 'capacity_audit:';
  private readonly CAPACITY_UPDATES_STREAM = 'capacity_updates';

  constructor() {
    this.initializeRedis();
  }

  private async initializeRedis() {
    try {
      this.redisClient = Redis.createClient({
        url: process.env.REDIS_URL || 'redis://localhost:6379'
      });

      this.redisClient.on('error', (err) => {
        this.logger.error('Redis Client Error', err);
      });

      this.redisClient.on('connect', () => {
        this.logger.log('Connected to Redis');
      });

      await this.redisClient.connect();
    } catch (error) {
      this.logger.error('Failed to initialize Redis connection', error);
      throw error;
    }
  }

  /**
   * Updates vehicle capacity and immediately recalculates eligibility
   * Requirements: 6.6, 6.7
   */
  async updateVehicleCapacity(
    vehicleId: string,
    update: CapacityUpdate,
    currentVehicle?: Vehicle
  ): Promise<CapacityAuditLog> {
    this.logger.log(`Updating capacity for vehicle ${vehicleId}: ${update.reason}`);

    try {
      // Get current capacity from cache or database
      const currentCapacity = await this.getCurrentCapacity(vehicleId, currentVehicle);
      const previousCapacity = { ...currentCapacity };

      // Calculate new capacity
      const newCapacity: VehicleCapacity = {
        ...currentCapacity,
        currentWeight: Math.max(0, currentCapacity.currentWeight + update.capacityChange.weightDelta),
        currentVolume: Math.max(0, currentCapacity.currentVolume + update.capacityChange.volumeDelta)
      };

      // Validate capacity doesn't exceed maximum
      if (newCapacity.currentWeight > newCapacity.maxWeight) {
        throw new Error(`Weight capacity exceeded: ${newCapacity.currentWeight}kg > ${newCapacity.maxWeight}kg`);
      }
      if (newCapacity.currentVolume > newCapacity.maxVolume) {
        throw new Error(`Volume capacity exceeded: ${newCapacity.currentVolume}cm³ > ${newCapacity.maxVolume}cm³`);
      }

      // Update capacity in cache
      await this.updateCapacityInCache(vehicleId, newCapacity);

      // Recalculate eligibility
      const eligibilityImpact = await this.recalculateEligibility(vehicleId, newCapacity, currentVehicle);

      // Create audit log
      const auditLog: CapacityAuditLog = {
        id: this.generateAuditId(),
        vehicleId,
        previousCapacity,
        newCapacity,
        update,
        eligibilityImpact
      };

      // Store audit log
      await this.storeAuditLog(auditLog);

      // Publish capacity update event
      await this.publishCapacityUpdate(auditLog);

      this.logger.log(
        `Capacity updated for vehicle ${vehicleId}. ` +
        `Weight: ${previousCapacity.currentWeight}kg → ${newCapacity.currentWeight}kg, ` +
        `Volume: ${previousCapacity.currentVolume}cm³ → ${newCapacity.currentVolume}cm³. ` +
        `Eligibility: ${eligibilityImpact.wasEligible} → ${eligibilityImpact.isEligible}`
      );

      return auditLog;
    } catch (error) {
      this.logger.error(`Failed to update capacity for vehicle ${vehicleId}`, error);
      throw error;
    }
  }

  /**
   * Gets current vehicle capacity from cache or fallback to provided vehicle data
   */
  private async getCurrentCapacity(vehicleId: string, fallbackVehicle?: Vehicle): Promise<VehicleCapacity> {
    try {
      const cachedCapacity = await this.redisClient.hGetAll(`${this.CAPACITY_KEY_PREFIX}${vehicleId}`);
      
      if (Object.keys(cachedCapacity).length > 0) {
        return {
          maxWeight: parseFloat(cachedCapacity.maxWeight),
          maxVolume: parseFloat(cachedCapacity.maxVolume),
          currentWeight: parseFloat(cachedCapacity.currentWeight),
          currentVolume: parseFloat(cachedCapacity.currentVolume)
        };
      }

      if (fallbackVehicle) {
        // Cache the capacity for future use
        await this.updateCapacityInCache(vehicleId, fallbackVehicle.capacity);
        return fallbackVehicle.capacity;
      }

      throw new Error(`No capacity data found for vehicle ${vehicleId}`);
    } catch (error) {
      this.logger.error(`Failed to get current capacity for vehicle ${vehicleId}`, error);
      throw error;
    }
  }

  /**
   * Updates capacity in Redis cache
   */
  private async updateCapacityInCache(vehicleId: string, capacity: VehicleCapacity): Promise<void> {
    const key = `${this.CAPACITY_KEY_PREFIX}${vehicleId}`;
    await this.redisClient.hSet(key, {
      maxWeight: capacity.maxWeight.toString(),
      maxVolume: capacity.maxVolume.toString(),
      currentWeight: capacity.currentWeight.toString(),
      currentVolume: capacity.currentVolume.toString(),
      lastUpdated: new Date().toISOString()
    });

    // Set expiration to prevent stale data (24 hours)
    await this.redisClient.expire(key, 24 * 60 * 60);
  }

  /**
   * Recalculates vehicle eligibility for consolidation opportunities
   */
  private async recalculateEligibility(
    vehicleId: string,
    newCapacity: VehicleCapacity,
    vehicle?: Vehicle
  ): Promise<{ wasEligible: boolean; isEligible: boolean; affectedParcels: string[] }> {
    try {
      // Get previous eligibility status
      const previousEligibility = await this.getVehicleEligibilityStatus(vehicleId);
      const wasEligible = previousEligibility?.isEligible || false;

      // Calculate new eligibility based on available capacity
      const availableWeight = newCapacity.maxWeight - newCapacity.currentWeight;
      const availableVolume = newCapacity.maxVolume - newCapacity.currentVolume;

      // Get vehicle type constraints if vehicle is provided
      let constraints = {
        maxWeight: newCapacity.maxWeight,
        maxVolume: newCapacity.maxVolume,
        capacityBuffer: 0.1 // default buffer
      };

      if (vehicle) {
        const profile = VehicleTypeProfileManager.getProfile(vehicle.type);
        constraints = {
          maxWeight: Math.min(newCapacity.maxWeight, profile.maxWeightKg),
          maxVolume: Math.min(newCapacity.maxVolume, profile.maxVolumeCubicCm),
          capacityBuffer: profile.capacityBuffer
        };
      }

      // Apply capacity buffer
      const effectiveAvailableWeight = availableWeight * (1 - constraints.capacityBuffer);
      const effectiveAvailableVolume = availableVolume * (1 - constraints.capacityBuffer);

      // Vehicle is eligible if it has meaningful available capacity
      const minMeaningfulWeight = 1; // 1kg minimum
      const minMeaningfulVolume = 1000; // 1L minimum
      const isEligible = effectiveAvailableWeight >= minMeaningfulWeight && 
                        effectiveAvailableVolume >= minMeaningfulVolume;

      // Update eligibility status in cache
      const eligibilityStatus: VehicleEligibilityStatus = {
        vehicleId,
        isEligible,
        availableCapacity: {
          weight: effectiveAvailableWeight,
          volume: effectiveAvailableVolume
        },
        constraints,
        lastUpdated: new Date()
      };

      await this.updateEligibilityInCache(vehicleId, eligibilityStatus);

      // For now, return empty affected parcels array
      // In a full implementation, this would check pending consolidation requests
      const affectedParcels: string[] = [];

      return {
        wasEligible,
        isEligible,
        affectedParcels
      };
    } catch (error) {
      this.logger.error(`Failed to recalculate eligibility for vehicle ${vehicleId}`, error);
      throw error;
    }
  }

  /**
   * Gets vehicle eligibility status from cache
   */
  async getVehicleEligibilityStatus(vehicleId: string): Promise<VehicleEligibilityStatus | null> {
    try {
      const key = `${this.ELIGIBILITY_KEY_PREFIX}${vehicleId}`;
      const data = await this.redisClient.hGetAll(key);

      if (Object.keys(data).length === 0) {
        return null;
      }

      return {
        vehicleId,
        isEligible: data.isEligible === 'true',
        availableCapacity: {
          weight: parseFloat(data.availableWeight),
          volume: parseFloat(data.availableVolume)
        },
        constraints: {
          maxWeight: parseFloat(data.maxWeight),
          maxVolume: parseFloat(data.maxVolume),
          capacityBuffer: parseFloat(data.capacityBuffer)
        },
        lastUpdated: new Date(data.lastUpdated)
      };
    } catch (error) {
      this.logger.error(`Failed to get eligibility status for vehicle ${vehicleId}`, error);
      return null;
    }
  }

  /**
   * Updates eligibility status in cache
   */
  private async updateEligibilityInCache(vehicleId: string, status: VehicleEligibilityStatus): Promise<void> {
    const key = `${this.ELIGIBILITY_KEY_PREFIX}${vehicleId}`;
    await this.redisClient.hSet(key, {
      isEligible: status.isEligible.toString(),
      availableWeight: status.availableCapacity.weight.toString(),
      availableVolume: status.availableCapacity.volume.toString(),
      maxWeight: status.constraints.maxWeight.toString(),
      maxVolume: status.constraints.maxVolume.toString(),
      capacityBuffer: status.constraints.capacityBuffer.toString(),
      lastUpdated: status.lastUpdated.toISOString()
    });

    // Set expiration to prevent stale data (24 hours)
    await this.redisClient.expire(key, 24 * 60 * 60);
  }

  /**
   * Stores audit log in Redis
   */
  private async storeAuditLog(auditLog: CapacityAuditLog): Promise<void> {
    const key = `${this.AUDIT_LOG_KEY_PREFIX}${auditLog.id}`;
    await this.redisClient.set(key, JSON.stringify(auditLog), {
      EX: 30 * 24 * 60 * 60 // 30 days expiration
    });

    // Also add to vehicle-specific audit log list
    const vehicleAuditKey = `${this.AUDIT_LOG_KEY_PREFIX}vehicle:${auditLog.vehicleId}`;
    await this.redisClient.lPush(vehicleAuditKey, auditLog.id);
    await this.redisClient.lTrim(vehicleAuditKey, 0, 99); // Keep last 100 entries
    await this.redisClient.expire(vehicleAuditKey, 30 * 24 * 60 * 60);
  }

  /**
   * Publishes capacity update event to Redis stream
   */
  private async publishCapacityUpdate(auditLog: CapacityAuditLog): Promise<void> {
    try {
      await this.redisClient.xAdd(this.CAPACITY_UPDATES_STREAM, '*', {
        vehicleId: auditLog.vehicleId,
        event: 'CAPACITY_UPDATED',
        data: JSON.stringify(auditLog),
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      this.logger.error('Failed to publish capacity update event', error);
      // Don't throw error as this is not critical for the main operation
    }
  }

  /**
   * Gets capacity audit logs for a vehicle
   */
  async getVehicleAuditLogs(vehicleId: string, limit: number = 50): Promise<CapacityAuditLog[]> {
    try {
      const vehicleAuditKey = `${this.AUDIT_LOG_KEY_PREFIX}vehicle:${vehicleId}`;
      const auditIds = await this.redisClient.lRange(vehicleAuditKey, 0, limit - 1);

      const auditLogs: CapacityAuditLog[] = [];
      for (const auditId of auditIds) {
        const key = `${this.AUDIT_LOG_KEY_PREFIX}${auditId}`;
        const logData = await this.redisClient.get(key);
        if (logData) {
          auditLogs.push(JSON.parse(logData));
        }
      }

      return auditLogs;
    } catch (error) {
      this.logger.error(`Failed to get audit logs for vehicle ${vehicleId}`, error);
      return [];
    }
  }

  /**
   * Gets all eligible vehicles for consolidation
   */
  async getEligibleVehicles(region?: string): Promise<VehicleEligibilityStatus[]> {
    try {
      // In a full implementation, this would use Redis SCAN to find all eligibility keys
      // For now, return empty array as this would require integration with vehicle service
      return [];
    } catch (error) {
      this.logger.error('Failed to get eligible vehicles', error);
      return [];
    }
  }

  /**
   * Convenience method for parcel pickup
   */
  async recordParcelPickup(vehicleId: string, parcel: Parcel, updatedBy: string): Promise<CapacityAuditLog> {
    const parcelVolume = parcel.dimensions.length * parcel.dimensions.width * parcel.dimensions.height;
    
    const update: CapacityUpdate = {
      vehicleId,
      capacityChange: {
        weightDelta: parcel.weight,
        volumeDelta: parcelVolume
      },
      reason: 'PARCEL_PICKUP',
      parcelId: parcel.id,
      timestamp: new Date(),
      updatedBy
    };

    return this.updateVehicleCapacity(vehicleId, update);
  }

  /**
   * Convenience method for parcel delivery
   */
  async recordParcelDelivery(vehicleId: string, parcel: Parcel, updatedBy: string): Promise<CapacityAuditLog> {
    const parcelVolume = parcel.dimensions.length * parcel.dimensions.width * parcel.dimensions.height;
    
    const update: CapacityUpdate = {
      vehicleId,
      capacityChange: {
        weightDelta: -parcel.weight, // negative for delivery (removing weight)
        volumeDelta: -parcelVolume   // negative for delivery (removing volume)
      },
      reason: 'PARCEL_DELIVERY',
      parcelId: parcel.id,
      timestamp: new Date(),
      updatedBy
    };

    return this.updateVehicleCapacity(vehicleId, update);
  }

  /**
   * Manual capacity adjustment (for corrections or maintenance)
   */
  async adjustCapacity(
    vehicleId: string,
    weightDelta: number,
    volumeDelta: number,
    updatedBy: string,
    reason: string = 'Manual adjustment'
  ): Promise<CapacityAuditLog> {
    const update: CapacityUpdate = {
      vehicleId,
      capacityChange: {
        weightDelta,
        volumeDelta
      },
      reason: 'MANUAL_ADJUSTMENT',
      timestamp: new Date(),
      updatedBy
    };

    return this.updateVehicleCapacity(vehicleId, update);
  }

  /**
   * Generates unique audit ID
   */
  private generateAuditId(): string {
    return `audit_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Cleanup method for graceful shutdown
   */
  async onModuleDestroy() {
    if (this.redisClient) {
      await this.redisClient.quit();
    }
  }
}