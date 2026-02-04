import {
  GeoLocation,
  VehicleCapacity,
  VehicleType,
  VehicleStatus,
  RouteInfo,
} from './common';

export interface Vehicle {
  id: string;
  driverId: string;
  partnerId: string;
  type: VehicleType;
  licensePlate: string;
  capacity: VehicleCapacity;
  currentLocation: GeoLocation;
  status: VehicleStatus;
  currentRoute: RouteInfo;
  assignedParcels: string[];
  trustScore: number;
  lastLocationUpdate: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface VehicleConstraints {
  maxDeviationKm: number;
  maxDeviationMinutes: number;
  minTrustScore: number;
  capacityBuffer: number; // percentage buffer
}

export interface VehicleSearchFilters {
  type?: VehicleType[];
  status?: VehicleStatus[];
  partnerId?: string;
  region?: string;
  minTrustScore?: number;
  availableCapacity?: {
    minWeight: number;
    minVolume: number;
  };
}
