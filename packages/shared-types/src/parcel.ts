import {
  Address,
  Dimensions,
  ParcelPriority,
  ParcelStatus,
  GeoLocation,
} from './common';

export interface Parcel {
  id: string;
  trackingNumber: string;
  senderId: string;
  recipientId: string;
  pickupLocation: Address;
  deliveryLocation: Address;
  dimensions: Dimensions;
  weight: number; // in kg
  slaDeadline: Date;
  priority: ParcelPriority;
  status: ParcelStatus;
  custodyHistory: CustodyRecord[];
  specialInstructions?: string;
  value?: number; // monetary value
  createdAt: Date;
  updatedAt: Date;
}

export interface CustodyRecord {
  id: string;
  parcelId: string;
  fromEntity: string;
  toEntity: string;
  transferType: CustodyTransferType;
  location: GeoLocation;
  timestamp: Date;
  signature?: string;
  photo?: string;
  notes?: string;
  blockchainTxId?: string;
}

export type CustodyTransferType =
  | 'PICKUP'
  | 'DELIVERY'
  | 'CONSOLIDATION'
  | 'RETURN';

export interface ParcelSearchFilters {
  status?: ParcelStatus[];
  priority?: ParcelPriority[];
  dateRange?: {
    start: Date;
    end: Date;
  };
  region?: string;
  partnerId?: string;
}
