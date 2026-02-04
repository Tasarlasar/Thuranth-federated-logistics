// Common types used across the platform

export interface GeoLocation {
  latitude: number;
  longitude: number;
  accuracy?: number;
  timestamp?: Date;
}

export interface Address {
  street: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  coordinates?: GeoLocation;
}

export interface Dimensions {
  length: number; // in cm
  width: number; // in cm
  height: number; // in cm
}

export interface VehicleCapacity {
  maxWeight: number; // in kg
  maxVolume: number; // in cubic cm
  currentWeight: number;
  currentVolume: number;
}

export interface RouteInfo {
  waypoints: GeoLocation[];
  estimatedDuration: number; // in minutes
  estimatedDistance: number; // in km
  lastUpdated: Date;
}

export interface CostSavings {
  fuelSavings: number;
  timeSavings: number;
  carbonReduction: number; // in kg CO2
  operationalCost: number;
}

export interface RiskProfile {
  slaRisk: number; // 0-1 scale
  capacityRisk: number;
  routeRisk: number;
  trustRisk: number;
  overallRisk: number;
}

export type ParcelPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type ParcelStatus =
  | 'PENDING'
  | 'ASSIGNED'
  | 'IN_TRANSIT'
  | 'DELIVERED'
  | 'FAILED';
export type VehicleType = '2W' | '4W';
export type VehicleStatus = 'IDLE' | 'ACTIVE' | 'MAINTENANCE' | 'OFFLINE';
export type DecisionType = 'APPROVE' | 'REJECT' | 'PENDING';
export type UserRole = 'DISPATCHER' | 'DRIVER' | 'ADMIN' | 'PARTNER';

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  timestamp: Date;
}

export interface PaginationParams {
  page: number;
  limit: number;
  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
