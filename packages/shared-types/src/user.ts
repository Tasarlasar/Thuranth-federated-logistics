import { UserRole } from './common';

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  partnerId?: string;
  permissions: Permission[];
  isActive: boolean;
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface Permission {
  resource: string;
  actions: string[];
}

export interface Driver extends User {
  licenseNumber: string;
  phoneNumber: string;
  vehicleIds: string[];
  currentVehicleId?: string;
  trustScore: number;
  isOnDuty: boolean;
}

export interface Partner {
  id: string;
  name: string;
  type: PartnerType;
  contactEmail: string;
  contactPhone: string;
  address: string;
  trustScore: number;
  isActive: boolean;
  contractDetails: ContractDetails;
  createdAt: Date;
  updatedAt: Date;
}

export type PartnerType =
  | 'LOGISTICS_PROVIDER'
  | 'DELIVERY_PARTNER'
  | 'WAREHOUSE_OPERATOR';

export interface ContractDetails {
  startDate: Date;
  endDate?: Date;
  serviceLevel: string;
  rateCard: RateCard[];
  slaRequirements: SLARequirement[];
}

export interface RateCard {
  serviceType: string;
  baseRate: number;
  perKmRate: number;
  perKgRate: number;
  currency: string;
}

export interface SLARequirement {
  metric: string;
  threshold: number;
  penalty: number;
}
