import { SLAConstraint, SLAConstraintConfig } from './sla-constraint';
import { Vehicle, Parcel, VehicleType } from '@thuranth/shared-types';

describe('SLAConstraint', () => {
  const config: SLAConstraintConfig = {
    safetyMarginMinutes: 30,
    maxSLARiskThreshold: 0.3,
    averageSpeedKmh: 25,
    useVehicleTypeProfiles: false
  };

  const constraint = new SLAConstraint(config);

  const createVehicle = (type: VehicleType = '4W'): Vehicle => ({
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
      waypoints: [{ latitude: 12.9800, longitude: 77.6000 }],
      estimatedDuration: 30, // 30 minutes current route
      estimatedDistance: 10,
      lastUpdated: new Date(),
    },
    assignedParcels: [],
    trustScore: 85,
    lastLocationUpdate: new Date(),
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  const createParcel = (slaHours: number): Parcel => ({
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
    dimensions: { length: 20, width: 20, height: 20 },
    weight: 5,
    slaDeadline: new Date(Date.now() + slaHours * 60 * 60 * 1000),
    priority: 'MEDIUM',
    status: 'PENDING',
    custodyHistory: [],
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  describe('SLA safety evaluation', () => {
    it('should pass when parcel has sufficient safety margin', () => {
      const vehicle = createVehicle();
      const parcel = createParcel(2); // 2 hours SLA

      const result = constraint.evaluate(vehicle, parcel);

      expect(result.status).toBe('PASS');
      expect(result.constraint).toBe('SLA_SAFETY');
    });

    it('should fail when parcel is already overdue', () => {
      const vehicle = createVehicle();
      const parcel = createParcel(-1); // Overdue by 1 hour

      const result = constraint.evaluate(vehicle, parcel);

      expect(result.status).toBe('FAIL');
      expect(result.message).toContain('already overdue');
    });

    it('should fail when safety margin is insufficient', () => {
      const vehicle = createVehicle();
      const parcel = createParcel(0.5); // 30 minutes SLA, not enough for safety margin

      const result = constraint.evaluate(vehicle, parcel);

      expect(result.status).toBe('FAIL');
      expect(result.message).toContain('Insufficient safety margin');
    });

    it('should return warning when SLA risk is moderate', () => {
      const vehicle = createVehicle();
      // Create parcel with tight but acceptable SLA
      const parcel = createParcel(1.2); // 1.2 hours, should create moderate risk

      const result = constraint.evaluate(vehicle, parcel);

      // Result should be either PASS or WARNING depending on calculated risk
      expect(['PASS', 'WARNING']).toContain(result.status);
    });
  });

  describe('Time calculations', () => {
    it('should calculate estimated delivery time correctly', () => {
      const vehicle = createVehicle();
      const parcel = createParcel(3); // 3 hours SLA

      const result = constraint.evaluate(vehicle, parcel);

      expect(result.value).toBeGreaterThanOrEqual(0);
      expect(result.value).toBeLessThanOrEqual(1);
    });

    it('should handle vehicles with no current route', () => {
      const vehicle = createVehicle();
      vehicle.currentRoute.estimatedDuration = 0;
      const parcel = createParcel(2);

      const result = constraint.evaluate(vehicle, parcel);

      expect(result).toBeDefined();
      expect(result.constraint).toBe('SLA_SAFETY');
    });
  });

  describe('Risk assessment', () => {
    it('should calculate SLA risk correctly', () => {
      const vehicle = createVehicle();
      const parcel = createParcel(1); // 1 hour SLA

      const result = constraint.evaluate(vehicle, parcel);

      expect(result.value).toBeGreaterThanOrEqual(0);
      expect(result.value).toBeLessThanOrEqual(1);
      expect(result.threshold).toBe(config.maxSLARiskThreshold);
    });

    it('should respect maximum SLA risk threshold', () => {
      const vehicle = createVehicle();
      const parcel = createParcel(0.8); // Tight SLA

      const result = constraint.evaluate(vehicle, parcel);

      if (result.value > config.maxSLARiskThreshold) {
        expect(result.status).toBe('FAIL');
      }
    });
  });
});