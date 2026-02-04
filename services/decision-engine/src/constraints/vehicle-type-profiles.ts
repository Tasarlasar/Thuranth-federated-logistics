import { VehicleType } from '@thuranth/shared-types';

/**
 * Vehicle type-specific constraint profiles
 * Implements stricter limits for two-wheelers and higher flexibility for four-wheelers
 * Requirements: 6.4, 6.5
 */

export interface VehicleTypeConstraintProfile {
  // Capacity constraints
  maxWeightKg: number;
  maxVolumeCubicCm: number;
  capacityBuffer: number; // percentage buffer (e.g., 0.1 for 10%)
  
  // Route deviation constraints
  maxDeviationKm: number;
  maxDeviationMinutes: number;
  
  // SLA constraints
  safetyMarginMinutes: number;
  maxSLARiskThreshold: number;
  
  // Trust score constraints
  minTrustScore: number;
  
  // Operational constraints
  maxStopsPerRoute: number;
  maxHandlingTimeMinutes: number;
  averageSpeedKmh: number;
}

export class VehicleTypeProfileManager {
  private static readonly profiles: Record<VehicleType, VehicleTypeConstraintProfile> = {
    '2W': {
      // Stricter capacity limits for two-wheelers
      maxWeightKg: 25, // Lower weight limit
      maxVolumeCubicCm: 50000, // 50L volume limit
      capacityBuffer: 0.15, // Higher safety buffer (15%)
      
      // Stricter route deviation limits
      maxDeviationKm: 3, // Maximum 3km deviation
      maxDeviationMinutes: 15, // Maximum 15 minutes deviation
      
      // Stricter SLA requirements
      safetyMarginMinutes: 30, // Higher safety margin
      maxSLARiskThreshold: 0.2, // Lower risk tolerance (20%)
      
      // Higher trust score requirement
      minTrustScore: 75, // Minimum 75% trust score
      
      // Operational limits
      maxStopsPerRoute: 3, // Maximum 3 additional stops
      maxHandlingTimeMinutes: 5, // 5 minutes per stop
      averageSpeedKmh: 25, // Lower average speed in traffic
    },
    
    '4W': {
      // Higher flexibility for four-wheelers
      maxWeightKg: 100, // Higher weight limit
      maxVolumeCubicCm: 200000, // 200L volume limit
      capacityBuffer: 0.1, // Standard safety buffer (10%)
      
      // More flexible route deviation
      maxDeviationKm: 8, // Maximum 8km deviation
      maxDeviationMinutes: 30, // Maximum 30 minutes deviation
      
      // Standard SLA requirements
      safetyMarginMinutes: 20, // Standard safety margin
      maxSLARiskThreshold: 0.3, // Higher risk tolerance (30%)
      
      // Standard trust score requirement
      minTrustScore: 65, // Minimum 65% trust score
      
      // Higher operational capacity
      maxStopsPerRoute: 6, // Maximum 6 additional stops
      maxHandlingTimeMinutes: 8, // 8 minutes per stop
      averageSpeedKmh: 35, // Higher average speed
    }
  };

  /**
   * Gets the constraint profile for a specific vehicle type
   */
  static getProfile(vehicleType: VehicleType): VehicleTypeConstraintProfile {
    const profile = this.profiles[vehicleType];
    if (!profile) {
      throw new Error(`Unknown vehicle type: ${vehicleType}`);
    }
    return { ...profile }; // Return a copy to prevent modification
  }

  /**
   * Gets all available vehicle type profiles
   */
  static getAllProfiles(): Record<VehicleType, VehicleTypeConstraintProfile> {
    return Object.entries(this.profiles).reduce((acc, [type, profile]) => {
      acc[type as VehicleType] = { ...profile };
      return acc;
    }, {} as Record<VehicleType, VehicleTypeConstraintProfile>);
  }

  /**
   * Validates if a vehicle type profile is valid
   */
  static validateProfile(profile: VehicleTypeConstraintProfile): boolean {
    return (
      profile.maxWeightKg > 0 &&
      profile.maxVolumeCubicCm > 0 &&
      profile.capacityBuffer >= 0 && profile.capacityBuffer < 1 &&
      profile.maxDeviationKm > 0 &&
      profile.maxDeviationMinutes > 0 &&
      profile.safetyMarginMinutes > 0 &&
      profile.maxSLARiskThreshold > 0 && profile.maxSLARiskThreshold <= 1 &&
      profile.minTrustScore >= 0 && profile.minTrustScore <= 100 &&
      profile.maxStopsPerRoute > 0 &&
      profile.maxHandlingTimeMinutes > 0 &&
      profile.averageSpeedKmh > 0
    );
  }

  /**
   * Compares two vehicle types and returns which is more restrictive
   */
  static compareRestrictiveness(type1: VehicleType, type2: VehicleType): VehicleType {
    const profile1 = this.getProfile(type1);
    const profile2 = this.getProfile(type2);
    
    // Calculate restrictiveness score (lower is more restrictive)
    const score1 = this.calculateRestrictivenessScore(profile1);
    const score2 = this.calculateRestrictivenessScore(profile2);
    
    return score1 <= score2 ? type1 : type2;
  }

  /**
   * Calculates a restrictiveness score for a profile
   * Lower scores indicate more restrictive profiles
   */
  private static calculateRestrictivenessScore(profile: VehicleTypeConstraintProfile): number {
    return (
      profile.maxWeightKg * 0.2 +
      profile.maxVolumeCubicCm * 0.0001 +
      profile.maxDeviationKm * 0.3 +
      profile.maxDeviationMinutes * 0.1 +
      (1 - profile.capacityBuffer) * 10 +
      profile.maxSLARiskThreshold * 20 +
      profile.maxStopsPerRoute * 2
    );
  }

  /**
   * Gets a human-readable description of the differences between vehicle types
   */
  static getProfileComparison(): string {
    const twoWheeler = this.getProfile('2W');
    const fourWheeler = this.getProfile('4W');
    
    return `
Vehicle Type Constraint Comparison:

Two-Wheeler (2W) - Stricter Limits:
- Max Weight: ${twoWheeler.maxWeightKg}kg (vs ${fourWheeler.maxWeightKg}kg for 4W)
- Max Volume: ${twoWheeler.maxVolumeCubicCm/1000}L (vs ${fourWheeler.maxVolumeCubicCm/1000}L for 4W)
- Max Route Deviation: ${twoWheeler.maxDeviationKm}km/${twoWheeler.maxDeviationMinutes}min
- Safety Margin: ${twoWheeler.safetyMarginMinutes} minutes
- Max Stops: ${twoWheeler.maxStopsPerRoute}
- Min Trust Score: ${twoWheeler.minTrustScore}%

Four-Wheeler (4W) - Higher Flexibility:
- Max Weight: ${fourWheeler.maxWeightKg}kg
- Max Volume: ${fourWheeler.maxVolumeCubicCm/1000}L
- Max Route Deviation: ${fourWheeler.maxDeviationKm}km/${fourWheeler.maxDeviationMinutes}min
- Safety Margin: ${fourWheeler.safetyMarginMinutes} minutes
- Max Stops: ${fourWheeler.maxStopsPerRoute}
- Min Trust Score: ${fourWheeler.minTrustScore}%
    `.trim();
  }
}