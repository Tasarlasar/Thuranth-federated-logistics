import { CapacityConstraint, CapacityConstraintConfig } from './capacity-constraint';
import { Vehicle, Parcel, VehicleType } from '@thuranth/shared-types';

describe('CapacityConstraint', () => {
  const config: CapacityConstraintConfig = {
    capacityBuffer: 0.1, // 10% buffer
    twoWheelerMaxWeight: 20,
    twoWheelerMaxVolume: 50000, // 50L in cubic cm
    fourWheelerMaxWeight: 500,
    fourWheelerMaxVolume: 2000000, // 2000L in cubic cm
    useVehicleTypeProfiles: false
  };

  const constraint = new CapacityConstraint(config);

  const createVehicle = (type: VehicleType, currentWeight: number, currentVolume: number): Vehicle => ({
    id: 'vehicle-1',
    driverId: 'driver-1',
    partnerId: 'partner-1',
    type,
    licensePlate: 'ABC123',
    capacity: {
      maxWeight: type === '2W' ? 25 : 600,
      maxVolume: type === '2W' ? 60000 : 2500000,
      currentWeight,
      currentVolume,
    },
    currentLocation: { latitude: 12.9716, longitude: 77.5946 },
    status: 'ACTIVE',
    currentRoute: {
      waypoints: [],
      estimatedDuration: 30,
      estimatedDistance: 10,
      lastUpdated: new Date(),
    },
    assignedParcels: [],
    trustScore: 85,
    lastLocationUpdate: new Date(),
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  const createParcel = (weight: number, dimensions: { length: number; width: number; height: number }): Parcel => ({
    id: 'parcel-1',
    trackingNumber: 'TRK123',
    senderId: 'sender-1',
    recipientId: 'recipient-1',
    pickupLocation: {
      street: '123 Main St',
      city: 'Bangalore',
      state: 'Karnataka',
      postalCode: '560001',
      country: 'India',
      coordinates: { latitude: 12.9716, longitude: 77.5946 },
    },
    deliveryLocation: {
      street: '456 Oak St',
      city: 'Bangalore',
      state: 'Karnataka',
      postalCode: '560002',
      country: 'India',
      coordinates: { latitude: 12.9800, longitude: 77.6000 },
    },
    dimensions,
    weight,
    slaDeadline: new Date(Date.now() + 2 * 60 * 60 * 1000), // 2 hours from now
    priority: 'MEDIUM',
    status: 'PENDING',
    custodyHistory: [],
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  describe('Two-wheeler vehicles', () => {
    it('should pass when parcel fits within capacity limits', () => {
      const vehicle = createVehicle('2W', 10, 20000); // 15kg and 40L remaining
      const parcel = createParcel(5, { length: 20, width: 20, height: 20 }); // 5kg, 8L

      const result = constraint.evaluate(vehicle, parcel);

      expect(result.status).toBe('PASS');
      expect(result.constraint).toBe('CAPACITY');
      expect(result.value).toBeLessThan(1.0);
    });

    it('should fail when parcel weight exceeds capacity', () => {
      const vehicle = createVehicle('2W', 20, 20000); // 5kg remaining
      const parcel = createParcel(10, { length: 10, width: 10, height: 10 }); // 10kg, 1L

      const result = constraint.evaluate(vehicle, parcel);

      expect(result.status).toBe('FAIL');
      expect(result.message).toContain('weight exceeds two-wheeler limit');
    });

    it('should fail when parcel volume exceeds capacity', () => {
      const vehicle = createVehicle('2W', 10, 50000); // 15kg, 10L remaining
      const parcel = createParcel(5, { length: 50, width: 50, height: 50 }); // 5kg, 125L

      const result = constraint.evaluate(vehicle, parcel);

      expect(result.status).toBe('FAIL');
      expect(result.message).toContain('volume exceeds two-wheeler limit');
    });

    it('should apply vehicle type constraints for two-wheelers', () => {
      const vehicle = createVehicle('2W', 0, 0); // Empty vehicle
      const parcel = createParcel(25, { length: 10, width: 10, height: 10 }); // Exceeds 2W limit

      const result = constraint.evaluate(vehicle, parcel);

      expect(result.status).toBe('FAIL');
    });
  });

  describe('Four-wheeler vehicles', () => {
    it('should pass when parcel fits within capacity limits', () => {
      const vehicle = createVehicle('4W', 100, 500000); // 500kg and 2000L remaining
      const parcel = createParcel(50, { length: 50, width: 50, height: 50 }); // 50kg, 125L

      const result = constraint.evaluate(vehicle, parcel);

      expect(result.status).toBe('PASS');
      expect(result.constraint).toBe('CAPACITY');
    });

    it('should apply higher capacity limits for four-wheelers', () => {
      const vehicle = createVehicle('4W', 0, 0); // Empty vehicle
      const parcel = createParcel(100, { length: 30, width: 30, height: 30 }); // Would fail for 2W

      const result = constraint.evaluate(vehicle, parcel);

      expect(result.status).toBe('PASS');
    });
  });

  describe('Capacity buffer application', () => {
    it('should apply capacity buffer to remaining capacity', () => {
      const vehicle = createVehicle('2W', 20, 45000); // 5kg, 15L remaining
      // With 10% buffer: 4.5kg, 13.5L effective remaining
      const parcel = createParcel(4.8, { length: 20, width: 20, height: 20 }); // 4.8kg, 8L

      const result = constraint.evaluate(vehicle, parcel);

      expect(result.status).toBe('FAIL'); // Should fail due to buffer
    });
  });
});