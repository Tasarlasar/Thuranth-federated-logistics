import { Vehicle, Parcel, ConstraintResult, GeoLocation } from '@thuranth/shared-types';
import { VehicleTypeProfileManager } from './vehicle-type-profiles';

export interface SLAConstraintConfig {
  safetyMarginMinutes: number; // minimum safety buffer in minutes
  maxSLARiskThreshold: number; // maximum acceptable SLA risk (0-1)
  averageSpeedKmh: number; // average vehicle speed for time calculations
  useVehicleTypeProfiles: boolean; // whether to use new vehicle type profiles
}

export class SLAConstraint {
  constructor(private config: SLAConstraintConfig) {}

  /**
   * Evaluates if adding a parcel to the vehicle's route maintains SLA safety margins
   * Considers current route, delivery deadlines, and required safety buffers
   * Enhanced with vehicle type profiles for stricter 2W and flexible 4W constraints
   */
  evaluate(vehicle: Vehicle, parcel: Parcel, routeAnalysis?: RouteAnalysisResult): ConstraintResult {
    const currentTime = new Date();
    const parcelDeadline = parcel.slaDeadline;
    
    // Calculate time remaining until parcel deadline
    const timeRemainingMs = parcelDeadline.getTime() - currentTime.getTime();
    const timeRemainingMinutes = timeRemainingMs / (1000 * 60);
    
    // If parcel is already overdue, fail immediately
    if (timeRemainingMinutes <= 0) {
      return {
        constraint: 'SLA_SAFETY',
        status: 'FAIL',
        value: 0,
        threshold: this.getSafetyMarginMinutes(vehicle),
        message: `Parcel is already overdue by ${Math.abs(timeRemainingMinutes).toFixed(1)} minutes`
      };
    }
    
    // Calculate estimated delivery time with the new parcel
    const estimatedDeliveryTime = this.calculateEstimatedDeliveryTime(vehicle, parcel, routeAnalysis);
    
    // Calculate safety margin
    const safetyMarginMinutes = timeRemainingMinutes - estimatedDeliveryTime;
    
    // Get vehicle type-specific constraints
    const requiredSafetyMargin = this.getSafetyMarginMinutes(vehicle);
    const maxRiskThreshold = this.getMaxSLARiskThreshold(vehicle);
    
    // Check if safety margin meets minimum requirement
    const safetyMarginPass = safetyMarginMinutes >= requiredSafetyMargin;
    
    // Calculate SLA risk score (0 = no risk, 1 = maximum risk)
    const slaRisk = Math.max(0, 1 - (safetyMarginMinutes / requiredSafetyMargin));
    const riskPass = slaRisk <= maxRiskThreshold;
    
    const overallPass = safetyMarginPass && riskPass;
    
    const vehicleTypeLabel = vehicle.type === '2W' ? 'Two-wheeler' : 'Four-wheeler';
    
    return {
      constraint: 'SLA_SAFETY',
      status: overallPass ? 'PASS' : (slaRisk > 0.7 ? 'FAIL' : 'WARNING'),
      value: slaRisk,
      threshold: maxRiskThreshold,
      message: this.generateMessage(overallPass, safetyMarginMinutes, slaRisk, estimatedDeliveryTime, vehicleTypeLabel, requiredSafetyMargin)
    };
  }

  /**
   * Calculates estimated delivery time considering current route and new parcel
   */
  private calculateEstimatedDeliveryTime(
    vehicle: Vehicle, 
    parcel: Parcel, 
    routeAnalysis?: RouteAnalysisResult
  ): number {
    if (routeAnalysis) {
      // Use provided route analysis if available
      return routeAnalysis.estimatedDurationMinutes;
    }
    
    // Fallback calculation based on current route and distances
    const currentRouteTime = vehicle.currentRoute.estimatedDuration;
    
    // Estimate additional time for pickup and delivery
    const pickupDistance = this.calculateDistance(
      vehicle.currentLocation,
      parcel.pickupLocation.coordinates!
    );
    const deliveryDistance = this.calculateDistance(
      parcel.pickupLocation.coordinates!,
      parcel.deliveryLocation.coordinates!
    );
    
    const additionalTravelTime = (pickupDistance + deliveryDistance) / this.getAverageSpeed(vehicle) * 60;
    const handlingTime = this.config.useVehicleTypeProfiles 
      ? VehicleTypeProfileManager.getProfile(vehicle.type).maxHandlingTimeMinutes
      : 10; // 10 minutes for pickup and delivery handling
    
    return currentRouteTime + additionalTravelTime + handlingTime;
  }

  /**
   * Simple distance calculation using Haversine formula
   */
  private calculateDistance(point1: GeoLocation, point2: GeoLocation): number {
    const R = 6371; // Earth's radius in km
    const dLat = this.toRadians(point2.latitude - point1.latitude);
    const dLon = this.toRadians(point2.longitude - point1.longitude);
    
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(this.toRadians(point1.latitude)) * Math.cos(this.toRadians(point2.latitude)) *
              Math.sin(dLon / 2) * Math.sin(dLon / 2);
    
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  private toRadians(degrees: number): number {
    return degrees * (Math.PI / 180);
  }

  private generateMessage(
    overallPass: boolean,
    safetyMarginMinutes: number,
    slaRisk: number,
    estimatedDeliveryTime: number,
    vehicleTypeLabel: string,
    requiredSafetyMargin: number
  ): string {
    if (overallPass) {
      return `${vehicleTypeLabel} SLA safety check passed. Safety margin: ${safetyMarginMinutes.toFixed(1)} minutes (required: ${requiredSafetyMargin}), Risk: ${(slaRisk * 100).toFixed(1)}%`;
    }
    
    if (safetyMarginMinutes < requiredSafetyMargin) {
      return `${vehicleTypeLabel} SLA safety check failed: Insufficient safety margin (${safetyMarginMinutes.toFixed(1)} < ${requiredSafetyMargin} minutes)`;
    }
    
    return `${vehicleTypeLabel} SLA safety check failed: Risk too high (${(slaRisk * 100).toFixed(1)}% > ${(this.getMaxSLARiskThreshold({ type: vehicleTypeLabel.includes('Two') ? '2W' : '4W' } as Vehicle) * 100).toFixed(1)}%)`;
  }

  /**
   * Gets vehicle type-specific safety margin requirements
   */
  private getSafetyMarginMinutes(vehicle: Vehicle): number {
    if (this.config.useVehicleTypeProfiles) {
      const profile = VehicleTypeProfileManager.getProfile(vehicle.type);
      return profile.safetyMarginMinutes;
    }
    return this.config.safetyMarginMinutes;
  }

  /**
   * Gets vehicle type-specific SLA risk threshold
   */
  private getMaxSLARiskThreshold(vehicle: Vehicle): number {
    if (this.config.useVehicleTypeProfiles) {
      const profile = VehicleTypeProfileManager.getProfile(vehicle.type);
      return profile.maxSLARiskThreshold;
    }
    return this.config.maxSLARiskThreshold;
  }

  /**
   * Gets vehicle type-specific average speed
   */
  private getAverageSpeed(vehicle: Vehicle): number {
    if (this.config.useVehicleTypeProfiles) {
      const profile = VehicleTypeProfileManager.getProfile(vehicle.type);
      return profile.averageSpeedKmh;
    }
    return this.config.averageSpeedKmh;
  }
}

export interface RouteAnalysisResult {
  estimatedDurationMinutes: number;
  estimatedDistanceKm: number;
  deviationFromOriginalRoute: number;
}