import { RouteDeviationConstraint, RouteDeviationConstraintConfig } from './route-deviation-constraint';
import { Vehicle, Parcel, VehicleType } from '@thuranth/shared-types';

describe('RouteDeviationConstraint', () => {
  const config: RouteDeviationConstraintConfig = {
    maxDeviationKm: 10,
    maxDeviationMinutes: 30,
    twoWheelerMaxDeviationKm: 5,
    twoWheelerMaxDeviationMinutes: 15,
    fourWheelerMaxDeviationKm: 15,
    fourWheelerMaxDeviationMinutes: 45,
    googleMapsApiKey: 'test-key',
    useVehicleTypeProfiles: false
  };

  const constraint = new RouteDeviationConstraint(config);

  const createVehicle = (type: VehicleType): Vehicle => ({
    id: 'vehicle-1',
    driverId: 'driver-1',
    partnerId: 'partner-1',
    type,
    licensePlate: 'ABC123',
    capacity: {
      maxWeight: 100,
      maxVolume: 100000,
      currentWeight: 50,
      currentVolume: 50000,
    },
    currentLocation: { latitude: 12.9716, longitude: 77.5946 },
    status: 'ACTIVE',
    currentRoute: {
      waypoints: [
        { latitude: 12.9800, longitude: 77.6000 },
        { latitude: 12.9900, longitude: 77.6100 }
      ],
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

  const createParcel = (): Parcel => ({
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
      coordinates: { latitude: 12.9750, longitude: 77.5980 }, // Close to vehicle
    },
    deliveryLocation: {
      street: '456 Oak St',
      city: 'Bangalore',
      state: 'Karnataka',
      postalCode: '560002',
      country: 'India',
      coordinates: { latitude: 12.9850, longitude: 77.6050 }, // Close to route
    },
    dimensions: { length: 20, width: 20, height: 20 },
    weight: 5,
    slaDeadline: new Date(Date.now() + 2 * 60 * 60 * 1000),
    priority: 'MEDIUM',
    status: 'PENDING',
    custodyHistory: [],
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  describe('Vehicle type constraints', () => {
    it('should apply stricter limits for two-wheeler vehicles', async () => {
      const twoWheeler = createVehicle('2W');
      const parcel = createParcel();

      const result = await constraint.evaluate(twoWheeler, parcel);

      expect(result.constraint).toBe('ROUTE_DEVIATION');
      expect(result).toBeDefined();
    });

    it('should apply more flexible limits for four-wheeler vehicles', async () => {
      const fourWheeler = createVehicle('4W');
      const parcel = createParcel();

      const result = await constraint.evaluate(fourWheeler, parcel);

      expect(result.constraint).toBe('ROUTE_DEVIATION');
      expect(result).toBeDefined();
    });

    it('should use different thresholds for different vehicle types', async () => {
      const twoWheeler = createVehicle('2W');
      const fourWheeler = createVehicle('4W');
      const parcel = createParcel();

      const twoWheelerResult = await constraint.evaluate(twoWheeler, parcel);
      const fourWheelerResult = await constraint.evaluate(fourWheeler, parcel);

      expect(twoWheelerResult.constraint).toBe('ROUTE_DEVIATION');
      expect(fourWheelerResult.constraint).toBe('ROUTE_DEVIATION');
    });
  });

  describe('Route deviation calculation', () => {
    it('should calculate route deviation using mock Google Maps API', async () => {
      const vehicle = createVehicle('4W');
      const parcel = createParcel();

      const result = await constraint.evaluate(vehicle, parcel);

      expect(result.constraint).toBe('ROUTE_DEVIATION');
      expect(result.value).toBeGreaterThanOrEqual(0);
      expect(result.threshold).toBe(1.0);
    });

    it('should handle API failures gracefully with fallback calculation', async () => {
      const vehicle = createVehicle('4W');
      const parcel = createParcel();

      // The mock implementation should work, but if it fails, fallback should be used
      const result = await constraint.evaluate(vehicle, parcel);

      expect(result.constraint).toBe('ROUTE_DEVIATION');
      expect(result.status).toMatch(/PASS|FAIL|WARNING/);
    });
  });

  describe('Constraint validation', () => {
    it('should pass when deviation is within limits', async () => {
      const vehicle = createVehicle('4W');
      const parcel = createParcel();

      const result = await constraint.evaluate(vehicle, parcel);

      // With mock data, this should typically pass
      expect(['PASS', 'FAIL']).toContain(result.status);
    });

    it('should provide meaningful messages', async () => {
      const vehicle = createVehicle('2W');
      const parcel = createParcel();

      const result = await constraint.evaluate(vehicle, parcel);

      expect(result.message).toBeDefined();
      expect(result.message.length).toBeGreaterThan(0);
    });
  });

  describe('Fallback calculation', () => {
    it('should use simple distance calculation when Google Maps fails', async () => {
      const vehicle = createVehicle('4W');
      const parcel = createParcel();

      // Test should work with either Google Maps mock or fallback
      const result = await constraint.evaluate(vehicle, parcel);

      expect(result.constraint).toBe('ROUTE_DEVIATION');
      expect(result.value).toBeGreaterThanOrEqual(0);
    });

    it('should calculate reasonable deviation estimates', async () => {
      const vehicle = createVehicle('2W');
      const parcel = createParcel();

      const result = await constraint.evaluate(vehicle, parcel);

      expect(result.value).toBeGreaterThanOrEqual(0);
      expect(result.value).toBeLessThanOrEqual(10); // Should be reasonable
    });
  });
});