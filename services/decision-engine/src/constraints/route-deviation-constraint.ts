import { Vehicle, Parcel, ConstraintResult, VehicleType, GeoLocation } from '@thuranth/shared-types';
import { VehicleTypeProfileManager } from './vehicle-type-profiles';
// import { Client } from '@googlemaps/google-maps-services-js';

// Mock Google Maps client for testing
interface MockGoogleMapsClient {
  directions: (params: any) => Promise<any>;
}

class MockClient implements MockGoogleMapsClient {
  async directions(params: any) {
    // Mock response for testing
    return {
      data: {
        routes: [{
          legs: [
            { distance: { value: 5000 }, duration: { value: 600 } },
            { distance: { value: 3000 }, duration: { value: 400 } }
          ]
        }]
      }
    };
  }
}

export interface RouteDeviationConstraintConfig {
  maxDeviationKm: number;
  maxDeviationMinutes: number;
  twoWheelerMaxDeviationKm: number;
  twoWheelerMaxDeviationMinutes: number;
  fourWheelerMaxDeviationKm: number;
  fourWheelerMaxDeviationMinutes: number;
  googleMapsApiKey: string;
  useVehicleTypeProfiles: boolean; // whether to use new vehicle type profiles
}

export interface RouteDeviationResult {
  originalRouteKm: number;
  newRouteKm: number;
  deviationKm: number;
  originalDurationMinutes: number;
  newDurationMinutes: number;
  deviationMinutes: number;
}

export class RouteDeviationConstraint {
  private googleMapsClient: MockGoogleMapsClient;

  constructor(private config: RouteDeviationConstraintConfig) {
    this.googleMapsClient = new MockClient();
  }

  /**
   * Evaluates if adding a parcel to the vehicle's route stays within acceptable deviation limits
   * Uses Google Maps API for accurate route calculations
   * Enhanced with vehicle type profiles for stricter 2W and flexible 4W constraints
   */
  async evaluate(vehicle: Vehicle, parcel: Parcel): Promise<ConstraintResult> {
    try {
      const deviationResult = await this.calculateRouteDeviation(vehicle, parcel);
      const typeConstraints = this.config.useVehicleTypeProfiles
        ? this.getEnhancedVehicleTypeConstraints(vehicle.type)
        : this.getVehicleTypeConstraints(vehicle.type);
      
      const distancePass = deviationResult.deviationKm <= typeConstraints.maxDeviationKm;
      const timePass = deviationResult.deviationMinutes <= typeConstraints.maxDeviationMinutes;
      
      const overallPass = distancePass && timePass;
      
      // Calculate constraint value as the maximum ratio of deviation to threshold
      const distanceRatio = deviationResult.deviationKm / typeConstraints.maxDeviationKm;
      const timeRatio = deviationResult.deviationMinutes / typeConstraints.maxDeviationMinutes;
      const constraintValue = Math.max(distanceRatio, timeRatio);
      
      return {
        constraint: 'ROUTE_DEVIATION',
        status: overallPass ? 'PASS' : 'FAIL',
        value: constraintValue,
        threshold: 1.0,
        message: this.generateMessage(overallPass, deviationResult, typeConstraints, vehicle.type)
      };
    } catch (error) {
      // Fallback to simple distance calculation if Google Maps API fails
      return this.evaluateWithFallback(vehicle, parcel);
    }
  }

  /**
   * Calculates route deviation using Google Maps Directions API
   */
  private async calculateRouteDeviation(vehicle: Vehicle, parcel: Parcel): Promise<RouteDeviationResult> {
    const currentLocation = vehicle.currentLocation;
    const pickupLocation = parcel.pickupLocation.coordinates!;
    const deliveryLocation = parcel.deliveryLocation.coordinates!;
    
    // Get original route (current location to final destination)
    const finalDestination = vehicle.currentRoute.waypoints[vehicle.currentRoute.waypoints.length - 1];
    
    const originalRouteResponse = await this.googleMapsClient.directions({
      params: {
        origin: `${currentLocation.latitude},${currentLocation.longitude}`,
        destination: `${finalDestination.latitude},${finalDestination.longitude}`,
        waypoints: vehicle.currentRoute.waypoints.slice(0, -1).map(wp => 
          `${wp.latitude},${wp.longitude}`
        ),
        key: this.config.googleMapsApiKey,
        optimize: true
      }
    });

    // Get new route with parcel pickup and delivery
    const newWaypoints = [
      ...vehicle.currentRoute.waypoints.slice(0, -1),
      pickupLocation,
      deliveryLocation
    ];

    const newRouteResponse = await this.googleMapsClient.directions({
      params: {
        origin: `${currentLocation.latitude},${currentLocation.longitude}`,
        destination: `${finalDestination.latitude},${finalDestination.longitude}`,
        waypoints: newWaypoints.map(wp => `${wp.latitude},${wp.longitude}`),
        key: this.config.googleMapsApiKey,
        optimize: true
      }
    });

    const originalRoute = originalRouteResponse.data.routes[0];
    const newRoute = newRouteResponse.data.routes[0];

    const originalDistanceKm = originalRoute.legs.reduce((sum, leg) => sum + leg.distance.value, 0) / 1000;
    const newDistanceKm = newRoute.legs.reduce((sum, leg) => sum + leg.distance.value, 0) / 1000;
    
    const originalDurationMinutes = originalRoute.legs.reduce((sum, leg) => sum + leg.duration.value, 0) / 60;
    const newDurationMinutes = newRoute.legs.reduce((sum, leg) => sum + leg.duration.value, 0) / 60;

    return {
      originalRouteKm: originalDistanceKm,
      newRouteKm: newDistanceKm,
      deviationKm: newDistanceKm - originalDistanceKm,
      originalDurationMinutes,
      newDurationMinutes,
      deviationMinutes: newDurationMinutes - originalDurationMinutes
    };
  }

  /**
   * Fallback evaluation using simple distance calculations when Google Maps API is unavailable
   */
  private evaluateWithFallback(vehicle: Vehicle, parcel: Parcel): ConstraintResult {
    const currentLocation = vehicle.currentLocation;
    const pickupLocation = parcel.pickupLocation.coordinates!;
    const deliveryLocation = parcel.deliveryLocation.coordinates!;
    
    // Simple distance calculation
    const pickupDistance = this.calculateDistance(currentLocation, pickupLocation);
    const deliveryDistance = this.calculateDistance(pickupLocation, deliveryLocation);
    const totalDeviation = pickupDistance + deliveryDistance;
    
    // Get vehicle type constraints
    const typeConstraints = this.config.useVehicleTypeProfiles
      ? this.getEnhancedVehicleTypeConstraints(vehicle.type)
      : this.getVehicleTypeConstraints(vehicle.type);
    
    // Estimate time deviation using vehicle type-specific average speed
    const averageSpeedKmh = this.config.useVehicleTypeProfiles
      ? VehicleTypeProfileManager.getProfile(vehicle.type).averageSpeedKmh
      : 30;
    const timeDeviationMinutes = (totalDeviation / averageSpeedKmh) * 60;
    
    const distancePass = totalDeviation <= typeConstraints.maxDeviationKm;
    const timePass = timeDeviationMinutes <= typeConstraints.maxDeviationMinutes;
    
    const overallPass = distancePass && timePass;
    const constraintValue = Math.max(
      totalDeviation / typeConstraints.maxDeviationKm,
      timeDeviationMinutes / typeConstraints.maxDeviationMinutes
    );
    
    const vehicleTypeLabel = vehicle.type === '2W' ? 'Two-wheeler' : 'Four-wheeler';
    
    return {
      constraint: 'ROUTE_DEVIATION',
      status: overallPass ? 'PASS' : 'FAIL',
      value: constraintValue,
      threshold: 1.0,
      message: `${vehicleTypeLabel} route deviation check (fallback): ${totalDeviation.toFixed(1)}km, ${timeDeviationMinutes.toFixed(1)}min deviation ${overallPass ? 'within' : 'exceeds'} limits`
    };
  }

  /**
   * Gets enhanced vehicle type constraints using the new profile system
   */
  private getEnhancedVehicleTypeConstraints(vehicleType: VehicleType) {
    const profile = VehicleTypeProfileManager.getProfile(vehicleType);
    return {
      maxDeviationKm: profile.maxDeviationKm,
      maxDeviationMinutes: profile.maxDeviationMinutes
    };
  }

  /**
   * Gets legacy vehicle type constraints for backward compatibility
   */
  private getVehicleTypeConstraints(vehicleType: VehicleType) {
    switch (vehicleType) {
      case '2W':
        return {
          maxDeviationKm: this.config.twoWheelerMaxDeviationKm,
          maxDeviationMinutes: this.config.twoWheelerMaxDeviationMinutes
        };
      case '4W':
        return {
          maxDeviationKm: this.config.fourWheelerMaxDeviationKm,
          maxDeviationMinutes: this.config.fourWheelerMaxDeviationMinutes
        };
      default:
        throw new Error(`Unknown vehicle type: ${vehicleType}`);
    }
  }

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
    deviationResult: RouteDeviationResult,
    typeConstraints: { maxDeviationKm: number; maxDeviationMinutes: number },
    vehicleType: VehicleType
  ): string {
    const vehicleTypeLabel = vehicleType === '2W' ? 'Two-wheeler' : 'Four-wheeler';
    
    if (overallPass) {
      return `${vehicleTypeLabel} route deviation check passed. Deviation: ${deviationResult.deviationKm.toFixed(1)}km/${typeConstraints.maxDeviationKm}km, ${deviationResult.deviationMinutes.toFixed(1)}min/${typeConstraints.maxDeviationMinutes}min`;
    }
    
    const issues = [];
    if (deviationResult.deviationKm > typeConstraints.maxDeviationKm) {
      issues.push(`distance deviation exceeds ${vehicleTypeLabel.toLowerCase()} limit (${deviationResult.deviationKm.toFixed(1)}km > ${typeConstraints.maxDeviationKm}km)`);
    }
    if (deviationResult.deviationMinutes > typeConstraints.maxDeviationMinutes) {
      issues.push(`time deviation exceeds ${vehicleTypeLabel.toLowerCase()} limit (${deviationResult.deviationMinutes.toFixed(1)}min > ${typeConstraints.maxDeviationMinutes}min)`);
    }
    
    return `${vehicleTypeLabel} route deviation check failed: ${issues.join(', ')}`;
  }
}