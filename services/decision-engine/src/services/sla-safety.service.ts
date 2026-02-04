import { Injectable, Logger } from '@nestjs/common';
import {
  Vehicle,
  Parcel,
  GeoLocation,
  RouteInfo,
  ConstraintResult,
} from '@thuranth/shared-types';
import { VehicleTypeProfileManager } from '../constraints/vehicle-type-profiles';

export interface SLASafetyConfig {
  safetyMarginMinutes: number;
  maxSLARiskThreshold: number;
  averageSpeedKmh: number;
  useVehicleTypeProfiles: boolean;
  riskMonitoringIntervalMs: number;
  criticalRiskThreshold: number;
  highRiskThreshold: number;
  mediumRiskThreshold: number;
}

export interface SLAComplianceResult {
  isCompliant: boolean;
  safetyMarginMinutes: number;
  riskScore: number;
  estimatedDeliveryTime: Date;
  constraintResult: ConstraintResult;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
}

export interface RouteDeviationAnalysis {
  originalRoute: RouteInfo;
  modifiedRoute: RouteInfo;
  deviationKm: number;
  deviationMinutes: number;
  impactOnSLA: number; // minutes of additional delay
  isAcceptable: boolean;
}

export interface SLARiskAssessment {
  parcelId: string;
  vehicleId: string;
  currentRisk: number;
  projectedRisk: number;
  timeToViolation: number; // minutes until SLA violation
  mitigationSuggestions: string[];
  requiresImmediateAction: boolean;
}

@Injectable()
export class SLASafetyService {
  private readonly logger = new Logger(SLASafetyService.name);

  constructor(private config: SLASafetyConfig) {}

  /**
   * Performs comprehensive SLA compliance checking
   * Implements Requirements 7.1, 7.2
   */
  async checkSLACompliance(
    vehicle: Vehicle,
    parcel: Parcel,
    proposedRoute?: RouteInfo
  ): Promise<SLAComplianceResult> {
    this.logger.debug(`Checking SLA compliance for parcel ${parcel.id} with vehicle ${vehicle.id}`);

    try {
      // Calculate current time and parcel deadline
      const currentTime = new Date();
      const parcelDeadline = parcel.slaDeadline;
      
      // Calculate time remaining until deadline
      const timeRemainingMs = parcelDeadline.getTime() - currentTime.getTime();
      const timeRemainingMinutes = timeRemainingMs / (1000 * 60);
      
      // If parcel is already overdue, fail immediately
      if (timeRemainingMinutes <= 0) {
        return this.createFailedComplianceResult(
          parcel,
          vehicle,
          'Parcel is already overdue',
          0,
          1.0
        );
      }

      // Calculate estimated delivery time
      const estimatedDeliveryTime = await this.calculateEstimatedDeliveryTime(
        vehicle,
        parcel,
        proposedRoute
      );

      // Calculate safety margin
      const safetyMarginMinutes = timeRemainingMinutes - estimatedDeliveryTime;
      
      // Get vehicle type-specific requirements
      const requiredSafetyMargin = this.getSafetyMarginMinutes(vehicle);
      const maxRiskThreshold = this.getMaxSLARiskThreshold(vehicle);
      
      // Calculate risk score (0 = no risk, 1 = maximum risk)
      const riskScore = this.calculateSLARisk(safetyMarginMinutes, requiredSafetyMargin);
      
      // Determine compliance
      const isCompliant = safetyMarginMinutes >= requiredSafetyMargin && riskScore <= maxRiskThreshold;
      
      // Determine risk level
      const riskLevel = this.determineRiskLevel(riskScore);
      
      // Create constraint result
      const constraintResult: ConstraintResult = {
        constraint: 'SLA_SAFETY',
        status: isCompliant ? 'PASS' : (riskScore > 0.7 ? 'FAIL' : 'WARNING'),
        value: riskScore,
        threshold: maxRiskThreshold,
        message: this.generateComplianceMessage(
          isCompliant,
          safetyMarginMinutes,
          riskScore,
          requiredSafetyMargin,
          vehicle.type
        ),
      };

      const result: SLAComplianceResult = {
        isCompliant,
        safetyMarginMinutes,
        riskScore,
        estimatedDeliveryTime: new Date(currentTime.getTime() + estimatedDeliveryTime * 60 * 1000),
        constraintResult,
        riskLevel,
      };

      this.logger.debug(
        `SLA compliance check completed for parcel ${parcel.id}: ${isCompliant ? 'PASS' : 'FAIL'} ` +
        `(safety margin: ${safetyMarginMinutes.toFixed(1)}min, risk: ${(riskScore * 100).toFixed(1)}%)`
      );

      return result;
    } catch (error) {
      this.logger.error(`Error checking SLA compliance: ${error.message}`, error.stack);
      return this.createFailedComplianceResult(
        parcel,
        vehicle,
        'System error during SLA compliance check',
        0,
        1.0
      );
    }
  }

  /**
   * Analyzes route deviation impact on SLA compliance
   * Implements Requirements 7.3, 7.4
   */
  async analyzeRouteDeviationImpact(
    vehicle: Vehicle,
    parcel: Parcel,
    originalRoute: RouteInfo,
    modifiedRoute: RouteInfo
  ): Promise<RouteDeviationAnalysis> {
    this.logger.debug(`Analyzing route deviation impact for vehicle ${vehicle.id}`);

    try {
      // Calculate deviation metrics
      const deviationKm = Math.abs(modifiedRoute.estimatedDistance - originalRoute.estimatedDistance);
      const deviationMinutes = Math.abs(modifiedRoute.estimatedDuration - originalRoute.estimatedDuration);
      
      // Calculate SLA impact
      const impactOnSLA = this.calculateSLAImpact(deviationMinutes, vehicle, parcel);
      
      // Check if deviation is acceptable
      const isAcceptable = await this.isDeviationAcceptable(vehicle, deviationKm, deviationMinutes);

      const analysis: RouteDeviationAnalysis = {
        originalRoute,
        modifiedRoute,
        deviationKm,
        deviationMinutes,
        impactOnSLA,
        isAcceptable,
      };

      this.logger.debug(
        `Route deviation analysis completed: ${deviationKm.toFixed(2)}km, ` +
        `${deviationMinutes.toFixed(1)}min, SLA impact: ${impactOnSLA.toFixed(1)}min, ` +
        `acceptable: ${isAcceptable}`
      );

      return analysis;
    } catch (error) {
      this.logger.error(`Error analyzing route deviation: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Maintains safety buffers by adjusting route parameters
   * Implements Requirements 7.2, 7.3
   */
  async maintainSafetyBuffer(
    vehicle: Vehicle,
    parcels: Parcel[],
    currentRoute: RouteInfo
  ): Promise<RouteInfo> {
    this.logger.debug(`Maintaining safety buffer for vehicle ${vehicle.id} with ${parcels.length} parcels`);

    try {
      // Calculate minimum required buffer for all parcels
      const minRequiredBuffer = Math.max(
        ...parcels.map(parcel => this.getSafetyMarginMinutes(vehicle))
      );

      // Analyze current route efficiency
      const routeEfficiency = this.analyzeRouteEfficiency(currentRoute, parcels);
      
      // Optimize route to maintain safety buffers
      const optimizedRoute = await this.optimizeRouteForSafety(
        vehicle,
        parcels,
        currentRoute,
        minRequiredBuffer
      );

      this.logger.debug(
        `Safety buffer maintenance completed. Original duration: ${currentRoute.estimatedDuration}min, ` +
        `optimized: ${optimizedRoute.estimatedDuration}min`
      );

      return optimizedRoute;
    } catch (error) {
      this.logger.error(`Error maintaining safety buffer: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Performs real-time SLA risk assessment
   * Implements Requirements 7.5
   */
  async assessSLARisk(
    vehicle: Vehicle,
    parcels: Parcel[],
    currentRoute: RouteInfo
  ): Promise<SLARiskAssessment[]> {
    this.logger.debug(`Assessing SLA risk for vehicle ${vehicle.id} with ${parcels.length} parcels`);

    try {
      const riskAssessments: SLARiskAssessment[] = [];

      for (const parcel of parcels) {
        const assessment = await this.assessParcelSLARisk(vehicle, parcel, currentRoute);
        riskAssessments.push(assessment);
      }

      // Sort by risk level (highest risk first)
      riskAssessments.sort((a, b) => b.currentRisk - a.currentRisk);

      this.logger.debug(
        `SLA risk assessment completed. High risk parcels: ${
          riskAssessments.filter(a => a.currentRisk > this.config.highRiskThreshold).length
        }`
      );

      return riskAssessments;
    } catch (error) {
      this.logger.error(`Error assessing SLA risk: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Calculates estimated delivery time for a parcel
   */
  private async calculateEstimatedDeliveryTime(
    vehicle: Vehicle,
    parcel: Parcel,
    proposedRoute?: RouteInfo
  ): Promise<number> {
    if (proposedRoute) {
      return proposedRoute.estimatedDuration;
    }

    // Fallback calculation
    const currentRouteTime = vehicle.currentRoute.estimatedDuration;
    
    // Calculate additional travel time
    const pickupDistance = this.calculateDistance(
      vehicle.currentLocation,
      parcel.pickupLocation.coordinates!
    );
    const deliveryDistance = this.calculateDistance(
      parcel.pickupLocation.coordinates!,
      parcel.deliveryLocation.coordinates!
    );
    
    const additionalTravelTime = (pickupDistance + deliveryDistance) / this.getAverageSpeed(vehicle) * 60;
    const handlingTime = this.getHandlingTime(vehicle);
    
    return currentRouteTime + additionalTravelTime + handlingTime;
  }

  /**
   * Calculates SLA risk score based on safety margin
   */
  private calculateSLARisk(safetyMarginMinutes: number, requiredSafetyMargin: number): number {
    if (safetyMarginMinutes <= 0) {
      return 1.0; // Maximum risk if no safety margin
    }
    
    if (safetyMarginMinutes >= requiredSafetyMargin) {
      // Calculate risk based on how close we are to the minimum requirement
      const buffer = safetyMarginMinutes - requiredSafetyMargin;
      return Math.max(0, 1 - (buffer / requiredSafetyMargin));
    }
    
    // Risk increases exponentially as safety margin decreases below requirement
    return Math.min(1.0, 1 - (safetyMarginMinutes / requiredSafetyMargin));
  }

  /**
   * Determines risk level based on risk score
   */
  private determineRiskLevel(riskScore: number): 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' {
    if (riskScore >= this.config.criticalRiskThreshold) return 'CRITICAL';
    if (riskScore >= this.config.highRiskThreshold) return 'HIGH';
    if (riskScore >= this.config.mediumRiskThreshold) return 'MEDIUM';
    return 'LOW';
  }

  /**
   * Calculates SLA impact from route deviation
   */
  private calculateSLAImpact(deviationMinutes: number, vehicle: Vehicle, parcel: Parcel): number {
    // Base impact is the deviation time
    let impact = deviationMinutes;
    
    // Add buffer for uncertainty
    const uncertaintyBuffer = deviationMinutes * 0.2; // 20% uncertainty buffer
    impact += uncertaintyBuffer;
    
    // Adjust based on vehicle type
    if (vehicle.type === '2W') {
      // Two-wheelers are more affected by route changes
      impact *= 1.3;
    }
    
    // Adjust based on parcel priority
    if (parcel.priority === 'CRITICAL') {
      impact *= 1.5; // Higher impact for critical parcels
    }
    
    return impact;
  }

  /**
   * Checks if route deviation is acceptable
   */
  private async isDeviationAcceptable(
    vehicle: Vehicle,
    deviationKm: number,
    deviationMinutes: number
  ): Promise<boolean> {
    const profile = this.config.useVehicleTypeProfiles
      ? VehicleTypeProfileManager.getProfile(vehicle.type)
      : null;

    const maxDeviationKm = profile?.maxDeviationKm || 10;
    const maxDeviationMinutes = profile?.maxDeviationMinutes || 30;

    return deviationKm <= maxDeviationKm && deviationMinutes <= maxDeviationMinutes;
  }

  /**
   * Analyzes route efficiency
   */
  private analyzeRouteEfficiency(route: RouteInfo, parcels: Parcel[]): number {
    // Simple efficiency calculation based on distance vs. direct routes
    const totalDirectDistance = parcels.reduce((sum, parcel) => {
      return sum + this.calculateDistance(
        parcel.pickupLocation.coordinates!,
        parcel.deliveryLocation.coordinates!
      );
    }, 0);

    return totalDirectDistance / route.estimatedDistance;
  }

  /**
   * Optimizes route to maintain safety buffers
   */
  private async optimizeRouteForSafety(
    vehicle: Vehicle,
    parcels: Parcel[],
    currentRoute: RouteInfo,
    minRequiredBuffer: number
  ): Promise<RouteInfo> {
    // This is a simplified optimization - in practice, this would use
    // sophisticated routing algorithms
    
    const optimizedRoute: RouteInfo = {
      ...currentRoute,
      estimatedDuration: Math.max(
        currentRoute.estimatedDuration - minRequiredBuffer * 0.1,
        currentRoute.estimatedDuration * 0.9
      ),
      lastUpdated: new Date(),
    };

    return optimizedRoute;
  }

  /**
   * Assesses SLA risk for individual parcel
   */
  private async assessParcelSLARisk(
    vehicle: Vehicle,
    parcel: Parcel,
    currentRoute: RouteInfo
  ): Promise<SLARiskAssessment> {
    const currentTime = new Date();
    const timeToDeadline = (parcel.slaDeadline.getTime() - currentTime.getTime()) / (1000 * 60);
    const estimatedDeliveryTime = await this.calculateEstimatedDeliveryTime(vehicle, parcel);
    
    const currentRisk = this.calculateSLARisk(
      timeToDeadline - estimatedDeliveryTime,
      this.getSafetyMarginMinutes(vehicle)
    );
    
    // Project risk 30 minutes into the future
    const projectedRisk = this.calculateSLARisk(
      timeToDeadline - estimatedDeliveryTime - 30,
      this.getSafetyMarginMinutes(vehicle)
    );
    
    const timeToViolation = Math.max(0, timeToDeadline - estimatedDeliveryTime);
    
    return {
      parcelId: parcel.id,
      vehicleId: vehicle.id,
      currentRisk,
      projectedRisk,
      timeToViolation,
      mitigationSuggestions: this.generateMitigationSuggestions(currentRisk, timeToViolation),
      requiresImmediateAction: currentRisk >= this.config.highRiskThreshold,
    };
  }

  /**
   * Generates mitigation suggestions based on risk level
   */
  private generateMitigationSuggestions(riskScore: number, timeToViolation: number): string[] {
    const suggestions: string[] = [];
    
    if (riskScore >= this.config.criticalRiskThreshold) {
      suggestions.push('Dispatch emergency vehicle immediately');
      suggestions.push('Contact customer about potential delay');
      suggestions.push('Escalate to operations manager');
    } else if (riskScore >= this.config.highRiskThreshold) {
      suggestions.push('Reassign to faster vehicle');
      suggestions.push('Optimize route to reduce travel time');
      suggestions.push('Consider priority upgrade');
    } else if (riskScore >= this.config.mediumRiskThreshold) {
      suggestions.push('Monitor closely for changes');
      suggestions.push('Prepare contingency plan');
      suggestions.push('Consider route optimization');
    } else {
      suggestions.push('Continue normal monitoring');
    }
    
    if (timeToViolation < 60) {
      suggestions.unshift('Less than 1 hour to violation - immediate action required');
    }
    
    return suggestions;
  }

  // Helper methods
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

  private getSafetyMarginMinutes(vehicle: Vehicle): number {
    if (this.config.useVehicleTypeProfiles) {
      const profile = VehicleTypeProfileManager.getProfile(vehicle.type);
      return profile.safetyMarginMinutes;
    }
    return this.config.safetyMarginMinutes;
  }

  private getMaxSLARiskThreshold(vehicle: Vehicle): number {
    if (this.config.useVehicleTypeProfiles) {
      const profile = VehicleTypeProfileManager.getProfile(vehicle.type);
      return profile.maxSLARiskThreshold;
    }
    return this.config.maxSLARiskThreshold;
  }

  private getAverageSpeed(vehicle: Vehicle): number {
    if (this.config.useVehicleTypeProfiles) {
      const profile = VehicleTypeProfileManager.getProfile(vehicle.type);
      return profile.averageSpeedKmh;
    }
    return this.config.averageSpeedKmh;
  }

  private getHandlingTime(vehicle: Vehicle): number {
    if (this.config.useVehicleTypeProfiles) {
      const profile = VehicleTypeProfileManager.getProfile(vehicle.type);
      return profile.maxHandlingTimeMinutes;
    }
    return 10; // Default 10 minutes
  }

  private createFailedComplianceResult(
    parcel: Parcel,
    vehicle: Vehicle,
    message: string,
    safetyMargin: number,
    riskScore: number
  ): SLAComplianceResult {
    return {
      isCompliant: false,
      safetyMarginMinutes: safetyMargin,
      riskScore,
      estimatedDeliveryTime: new Date(),
      constraintResult: {
        constraint: 'SLA_SAFETY',
        status: 'FAIL',
        value: riskScore,
        threshold: this.getMaxSLARiskThreshold(vehicle),
        message,
      },
      riskLevel: 'CRITICAL',
    };
  }

  private generateComplianceMessage(
    isCompliant: boolean,
    safetyMarginMinutes: number,
    riskScore: number,
    requiredSafetyMargin: number,
    vehicleType: string
  ): string {
    const vehicleTypeLabel = vehicleType === '2W' ? 'Two-wheeler' : 'Four-wheeler';
    
    if (isCompliant) {
      return `${vehicleTypeLabel} SLA compliance check passed. Safety margin: ${safetyMarginMinutes.toFixed(1)} minutes (required: ${requiredSafetyMargin}), Risk: ${(riskScore * 100).toFixed(1)}%`;
    }
    
    if (safetyMarginMinutes < requiredSafetyMargin) {
      return `${vehicleTypeLabel} SLA compliance failed: Insufficient safety margin (${safetyMarginMinutes.toFixed(1)} < ${requiredSafetyMargin} minutes)`;
    }
    
    return `${vehicleTypeLabel} SLA compliance failed: Risk too high (${(riskScore * 100).toFixed(1)}%)`;
  }

  /**
   * Updates configuration
   */
  updateConfiguration(newConfig: Partial<SLASafetyConfig>): void {
    this.config = { ...this.config, ...newConfig };
    this.logger.log('SLA safety service configuration updated');
  }

  /**
   * Gets current configuration
   */
  getConfiguration(): SLASafetyConfig {
    return { ...this.config };
  }
}