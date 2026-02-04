import * as fc from 'fast-check';
import {
  GeoLocation,
  Address,
  Dimensions,
  VehicleCapacity,
  Parcel,
  Vehicle,
  ParcelPriority,
  ParcelStatus,
  VehicleType,
  VehicleStatus,
} from '@thuranth/shared-types';
import { generateUUID, generateTrackingNumber } from './crypto-utils';

/**
 * Property-based test generators for domain objects
 */

export const geoLocationArb = fc.record({
  latitude: fc.double({ min: -90, max: 90, noNaN: true }),
  longitude: fc.double({ min: -180, max: 180, noNaN: true }),
  accuracy: fc.option(fc.double({ min: 0, max: 100, noNaN: true }), { nil: undefined }),
  timestamp: fc.option(fc.date(), { nil: undefined }),
});

export const addressArb = fc.record({
  street: fc.string({ minLength: 5, maxLength: 100 }),
  city: fc.string({ minLength: 2, maxLength: 50 }),
  state: fc.string({ minLength: 2, maxLength: 50 }),
  postalCode: fc.string({ minLength: 5, maxLength: 10 }),
  country: fc.constant('India'),
  coordinates: fc.option(geoLocationArb, { nil: undefined }),
});

export const dimensionsArb = fc.record({
  length: fc.double({ min: 1, max: 200 }),
  width: fc.double({ min: 1, max: 200 }),
  height: fc.double({ min: 1, max: 200 }),
});

export const vehicleCapacityArb = fc
  .record({
    maxWeight: fc.double({ min: 10, max: 1000 }),
    maxVolume: fc.double({ min: 1000, max: 1000000 }),
    currentWeight: fc.double({ min: 0, max: 500 }),
    currentVolume: fc.double({ min: 0, max: 500000 }),
  })
  .filter(
    (capacity) =>
      capacity.currentWeight <= capacity.maxWeight &&
      capacity.currentVolume <= capacity.maxVolume
  );

export const parcelPriorityArb = fc.constantFrom(
  'LOW',
  'MEDIUM',
  'HIGH',
  'CRITICAL'
) as fc.Arbitrary<ParcelPriority>;

export const parcelStatusArb = fc.constantFrom(
  'PENDING',
  'ASSIGNED',
  'IN_TRANSIT',
  'DELIVERED',
  'FAILED'
) as fc.Arbitrary<ParcelStatus>;

export const vehicleTypeArb = fc.constantFrom(
  '2W',
  '4W'
) as fc.Arbitrary<VehicleType>;

export const vehicleStatusArb = fc.constantFrom(
  'IDLE',
  'ACTIVE',
  'MAINTENANCE',
  'OFFLINE'
) as fc.Arbitrary<VehicleStatus>;

export const parcelArb = fc.record({
  id: fc.constant(generateUUID()),
  trackingNumber: fc.constant(generateTrackingNumber()),
  senderId: fc.constant(generateUUID()),
  recipientId: fc.constant(generateUUID()),
  pickupLocation: addressArb,
  deliveryLocation: addressArb,
  dimensions: dimensionsArb,
  weight: fc.double({ min: 0.1, max: 50 }),
  slaDeadline: fc.date({
    min: new Date(),
    max: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  }),
  priority: parcelPriorityArb,
  status: parcelStatusArb,
  custodyHistory: fc.constant([]),
  specialInstructions: fc.option(fc.string({ maxLength: 200 }), {
    nil: undefined,
  }),
  value: fc.option(fc.double({ min: 100, max: 100000 }), { nil: undefined }),
  createdAt: fc.date({ max: new Date() }),
  updatedAt: fc.date({ max: new Date() }),
});

export const vehicleArb = fc.record({
  id: fc.constant(generateUUID()),
  driverId: fc.constant(generateUUID()),
  partnerId: fc.constant(generateUUID()),
  type: vehicleTypeArb,
  licensePlate: fc.string({ minLength: 8, maxLength: 12 }),
  capacity: vehicleCapacityArb,
  currentLocation: geoLocationArb,
  status: vehicleStatusArb,
  currentRoute: fc.record({
    waypoints: fc.array(geoLocationArb, { minLength: 2, maxLength: 10 }),
    estimatedDuration: fc.integer({ min: 10, max: 480 }),
    estimatedDistance: fc.double({ min: 1, max: 100 }),
    lastUpdated: fc.date({ max: new Date() }),
  }),
  assignedParcels: fc.array(fc.constant(generateUUID()), { maxLength: 10 }),
  trustScore: fc.double({ min: 0, max: 100 }),
  lastLocationUpdate: fc.date({ max: new Date() }),
  createdAt: fc.date({ max: new Date() }),
  updatedAt: fc.date({ max: new Date() }),
});

/**
 * Generate valid parcel-vehicle combinations for testing
 */
export const validConsolidationPairArb = fc
  .tuple(parcelArb, vehicleArb)
  .filter(([parcel, vehicle]) => {
    // Ensure vehicle has enough capacity
    const remainingWeight =
      vehicle.capacity.maxWeight - vehicle.capacity.currentWeight;
    const remainingVolume =
      vehicle.capacity.maxVolume - vehicle.capacity.currentVolume;

    return (
      remainingWeight >= parcel.weight &&
      remainingVolume >=
        parcel.dimensions.length *
          parcel.dimensions.width *
          parcel.dimensions.height &&
      vehicle.status === 'ACTIVE'
    );
  });

/**
 * Generate constraint violation scenarios
 */
export const constraintViolationArb = fc
  .tuple(parcelArb, vehicleArb)
  .filter(([parcel, vehicle]) => {
    // Ensure at least one constraint is violated
    const remainingWeight =
      vehicle.capacity.maxWeight - vehicle.capacity.currentWeight;
    const remainingVolume =
      vehicle.capacity.maxVolume - vehicle.capacity.currentVolume;
    const parcelVolume =
      parcel.dimensions.length *
      parcel.dimensions.width *
      parcel.dimensions.height;

    return (
      remainingWeight < parcel.weight ||
      remainingVolume < parcelVolume ||
      vehicle.status !== 'ACTIVE' ||
      vehicle.trustScore < 50
    );
  });
