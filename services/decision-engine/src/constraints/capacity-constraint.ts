import { Vehicle, Parcel, ConstraintResult, VehicleType } from '@thuranth/shared-types';
import { VehicleTypeProfileManager, VehicleTypeConstraintProfile } from './vehicle-type-profiles';

export interface CapacityConstraintConfig {
  capacityBuffer: number; // percentage buffer (e.g., 0.1 for 10%)
  twoWheelerMaxWeight: number; // kg
  twoWheelerMaxVolume: number; // cubic cm
  fourWheelerMaxWeight: number; // kg
  fourWheelerMaxVolume: number; // cubic cm
  useVehicleTypeProfiles: boolean; // whether to use new vehicle type profiles
}

export class CapacityConstraint {
  constructor(private config: CapacityConstraintConfig) {}

  /**
   * Evaluates if a parcel can fit in the vehicle's remaining capacity
   * Applies vehicle type-specific constraints and safety buffers
   * Enhanced with vehicle type profiles for stricter 2W and flexible 4W constraints
   */
  evaluate(vehicle: Vehicle, parcel: Parcel): ConstraintResult {
    const remainingWeight = vehicle.capacity.maxWeight - vehicle.capacity.currentWeight;
    const remainingVolume = vehicle.capacity.maxVolume - vehicle.capacity.currentVolume;
    
    // Calculate parcel volume from dimensions
    const parcelVolume = parcel.dimensions.length * parcel.dimensions.width * parcel.dimensions.height;
    
    // Get vehicle type-specific constraints
    const typeConstraints = this.config.useVehicleTypeProfiles 
      ? this.getEnhancedVehicleTypeConstraints(vehicle.type)
      : this.getVehicleTypeConstraints(vehicle.type);
    
    // Apply capacity buffer
    const effectiveRemainingWeight = remainingWeight * (1 - typeConstraints.capacityBuffer);
    const effectiveRemainingVolume = remainingVolume * (1 - typeConstraints.capacityBuffer);
    
    // Apply vehicle type-specific absolute limits
    const maxAllowedWeight = Math.min(effectiveRemainingWeight, typeConstraints.maxWeight);
    const maxAllowedVolume = Math.min(effectiveRemainingVolume, typeConstraints.maxVolume);
    
    // Check weight constraint
    const weightRatio = parcel.weight / maxAllowedWeight;
    const volumeRatio = parcelVolume / maxAllowedVolume;
    
    const weightPass = parcel.weight <= maxAllowedWeight;
    const volumePass = parcelVolume <= maxAllowedVolume;
    
    const overallPass = weightPass && volumePass;
    const constraintValue = Math.max(weightRatio, volumeRatio);
    
    return {
      constraint: 'CAPACITY',
      status: overallPass ? 'PASS' : 'FAIL',
      value: constraintValue,
      threshold: 1.0,
      message: this.generateMessage(
        overallPass, 
        weightPass, 
        volumePass, 
        parcel.weight, 
        parcelVolume, 
        maxAllowedWeight, 
        maxAllowedVolume,
        vehicle.type,
        typeConstraints.capacityBuffer
      )
    };
  }

  /**
   * Gets enhanced vehicle type constraints using the new profile system
   */
  private getEnhancedVehicleTypeConstraints(vehicleType: VehicleType) {
    const profile = VehicleTypeProfileManager.getProfile(vehicleType);
    return {
      maxWeight: profile.maxWeightKg,
      maxVolume: profile.maxVolumeCubicCm,
      capacityBuffer: profile.capacityBuffer
    };
  }

  /**
   * Gets legacy vehicle type constraints for backward compatibility
   */
  private getVehicleTypeConstraints(vehicleType: VehicleType) {
    switch (vehicleType) {
      case '2W':
        return {
          maxWeight: this.config.twoWheelerMaxWeight,
          maxVolume: this.config.twoWheelerMaxVolume,
          capacityBuffer: this.config.capacityBuffer
        };
      case '4W':
        return {
          maxWeight: this.config.fourWheelerMaxWeight,
          maxVolume: this.config.fourWheelerMaxVolume,
          capacityBuffer: this.config.capacityBuffer
        };
      default:
        throw new Error(`Unknown vehicle type: ${vehicleType}`);
    }
  }

  private generateMessage(
    overallPass: boolean,
    weightPass: boolean,
    volumePass: boolean,
    parcelWeight: number,
    parcelVolume: number,
    maxWeight: number,
    maxVolume: number,
    vehicleType: VehicleType,
    capacityBuffer: number
  ): string {
    const vehicleTypeLabel = vehicleType === '2W' ? 'Two-wheeler' : 'Four-wheeler';
    const bufferLabel = `${(capacityBuffer * 100).toFixed(0)}% buffer`;
    
    if (overallPass) {
      return `${vehicleTypeLabel} capacity check passed (${bufferLabel}). Parcel fits within available capacity (${parcelWeight.toFixed(1)}kg/${maxWeight.toFixed(1)}kg, ${(parcelVolume/1000).toFixed(1)}L/${(maxVolume/1000).toFixed(1)}L)`;
    }
    
    const issues = [];
    if (!weightPass) {
      issues.push(`weight exceeds ${vehicleTypeLabel.toLowerCase()} limit (${parcelWeight.toFixed(1)}kg > ${maxWeight.toFixed(1)}kg)`);
    }
    if (!volumePass) {
      issues.push(`volume exceeds ${vehicleTypeLabel.toLowerCase()} limit (${(parcelVolume/1000).toFixed(1)}L > ${(maxVolume/1000).toFixed(1)}L)`);
    }
    
    return `${vehicleTypeLabel} capacity check failed (${bufferLabel}): ${issues.join(', ')}`;
  }
}