import { Vehicle, Parcel, ConstraintResult, VehicleType } from '@thuranth/shared-types';
import { VehicleTypeProfileManager } from './vehicle-type-profiles';

export interface TrustScoreConstraintConfig {
  minTrustScore: number; // minimum acceptable trust score (0-100)
  twoWheelerMinTrustScore: number; // stricter requirement for 2W
  fourWheelerMinTrustScore: number; // requirement for 4W
  criticalParcelMinTrustScore: number; // higher requirement for critical parcels
  warningThreshold: number; // threshold for warning status
  useVehicleTypeProfiles: boolean; // whether to use new vehicle type profiles
}

export class TrustScoreConstraint {
  constructor(private config: TrustScoreConstraintConfig) {}

  /**
   * Evaluates if the vehicle's trust score meets the minimum requirements
   * Applies different thresholds based on vehicle type and parcel priority
   * Enhanced with vehicle type profiles for stricter 2W and flexible 4W constraints
   */
  evaluate(vehicle: Vehicle, parcel: Parcel): ConstraintResult {
    const vehicleTrustScore = vehicle.trustScore;
    const requiredTrustScore = this.getRequiredTrustScore(vehicle.type, parcel.priority);
    
    // Check if trust score meets minimum requirement
    const trustScorePass = vehicleTrustScore >= requiredTrustScore;
    
    // Check if trust score is in warning range
    const warningThreshold = requiredTrustScore + this.config.warningThreshold;
    const isWarning = vehicleTrustScore >= requiredTrustScore && vehicleTrustScore < warningThreshold;
    
    // Calculate constraint value as ratio of actual to required score
    const constraintValue = requiredTrustScore > 0 ? vehicleTrustScore / requiredTrustScore : 1.0;
    
    let status: 'PASS' | 'FAIL' | 'WARNING';
    if (!trustScorePass) {
      status = 'FAIL';
    } else if (isWarning) {
      status = 'WARNING';
    } else {
      status = 'PASS';
    }
    
    const vehicleTypeLabel = vehicle.type === '2W' ? 'Two-wheeler' : 'Four-wheeler';
    
    return {
      constraint: 'TRUST_SCORE',
      status,
      value: constraintValue,
      threshold: 1.0,
      message: this.generateMessage(status, vehicleTrustScore, requiredTrustScore, vehicleTypeLabel, parcel.priority)
    };
  }

  /**
   * Determines the required trust score based on vehicle type and parcel priority
   * Enhanced with vehicle type profiles
   */
  private getRequiredTrustScore(vehicleType: VehicleType, parcelPriority: string): number {
    // Apply parcel priority requirements first
    if (parcelPriority === 'CRITICAL') {
      return this.config.criticalParcelMinTrustScore;
    }
    
    // Use vehicle type profiles if enabled
    if (this.config.useVehicleTypeProfiles) {
      const profile = VehicleTypeProfileManager.getProfile(vehicleType);
      return profile.minTrustScore;
    }
    
    // Apply legacy vehicle type-specific requirements
    switch (vehicleType) {
      case '2W':
        return this.config.twoWheelerMinTrustScore;
      case '4W':
        return this.config.fourWheelerMinTrustScore;
      default:
        return this.config.minTrustScore;
    }
  }

  /**
   * Gets trust score category for reporting
   */
  private getTrustScoreCategory(score: number): string {
    if (score >= 90) return 'Excellent';
    if (score >= 80) return 'Very Good';
    if (score >= 70) return 'Good';
    if (score >= 60) return 'Fair';
    if (score >= 50) return 'Poor';
    return 'Very Poor';
  }

  private generateMessage(
    status: 'PASS' | 'FAIL' | 'WARNING',
    actualScore: number,
    requiredScore: number,
    vehicleTypeLabel: string,
    parcelPriority: string
  ): string {
    const scoreCategory = this.getTrustScoreCategory(actualScore);
    
    switch (status) {
      case 'PASS':
        return `${vehicleTypeLabel} trust score check passed. Vehicle score: ${actualScore.toFixed(1)} (${scoreCategory}) meets requirement: ${requiredScore.toFixed(1)} for ${parcelPriority} priority parcel`;
      
      case 'WARNING':
        return `${vehicleTypeLabel} trust score check passed with warning. Vehicle score: ${actualScore.toFixed(1)} (${scoreCategory}) meets minimum requirement: ${requiredScore.toFixed(1)} but is below recommended threshold`;
      
      case 'FAIL':
        return `${vehicleTypeLabel} trust score check failed. Vehicle score: ${actualScore.toFixed(1)} (${scoreCategory}) below requirement: ${requiredScore.toFixed(1)} for ${parcelPriority} priority parcel`;
      
      default:
        return `Trust score evaluation error`;
    }
  }

  /**
   * Validates trust score constraint configuration
   */
  static validateConfig(config: TrustScoreConstraintConfig): void {
    if (config.minTrustScore < 0 || config.minTrustScore > 100) {
      throw new Error('minTrustScore must be between 0 and 100');
    }
    
    if (config.twoWheelerMinTrustScore < 0 || config.twoWheelerMinTrustScore > 100) {
      throw new Error('twoWheelerMinTrustScore must be between 0 and 100');
    }
    
    if (config.fourWheelerMinTrustScore < 0 || config.fourWheelerMinTrustScore > 100) {
      throw new Error('fourWheelerMinTrustScore must be between 0 and 100');
    }
    
    if (config.criticalParcelMinTrustScore < 0 || config.criticalParcelMinTrustScore > 100) {
      throw new Error('criticalParcelMinTrustScore must be between 0 and 100');
    }
    
    if (config.warningThreshold < 0) {
      throw new Error('warningThreshold must be non-negative');
    }
  }
}