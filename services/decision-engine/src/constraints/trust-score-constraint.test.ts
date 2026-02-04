import { TrustScoreConstraint, TrustScoreConstraintConfig } from './trust-score-constraint';
import { Vehicle, Parcel, VehicleType, ParcelPriority } from '@thuranth/shared-types';

describe('TrustScoreConstraint', () => {
  const config: TrustScoreConstraintConfig = {
    minTrustScore: 60,
    twoWheelerMinTrustScore: 70,
    fourWheelerMinTrustScore: 65,
    criticalParcelMinTrustScore: 85,
    warningThreshold: 10,
    useVehicleTypeProfiles: false
  };

  const constraint = new TrustScoreConstraint(config);

  const createVehicle = (type: VehicleType, trustScore: number): Vehicle => ({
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
      waypoints: [],
      estimatedDuration: 30,
      estimatedDistance: 10,
      lastUpdated: new Date(),
    },
    assignedParcels: [],
    trustScore,
    lastLocationUpdate: new Date(),
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  const createParcel = (priority: ParcelPriority): Parcel => ({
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
    slaDeadline: new Date(Date.now() + 2 * 60 * 60 * 1000),
    priority,
    status: 'PENDING',
    custodyHistory: [],
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  describe('Vehicle type requirements', () => {
    it('should pass when 2W vehicle meets trust score requirement', () => {
      const vehicle = createVehicle('2W', 85); // Well above threshold + warning buffer
      const parcel = createParcel('MEDIUM');

      const result = constraint.evaluate(vehicle, parcel);

      expect(result.status).toBe('PASS');
      expect(result.constraint).toBe('TRUST_SCORE');
    });

    it('should fail when 2W vehicle does not meet trust score requirement', () => {
      const vehicle = createVehicle('2W', 65);
      const parcel = createParcel('MEDIUM');

      const result = constraint.evaluate(vehicle, parcel);

      expect(result.status).toBe('FAIL');
      expect(result.message).toContain('below requirement');
    });

    it('should pass when 4W vehicle meets trust score requirement', () => {
      const vehicle = createVehicle('4W', 80); // Well above threshold + warning buffer
      const parcel = createParcel('MEDIUM');

      const result = constraint.evaluate(vehicle, parcel);

      expect(result.status).toBe('PASS');
    });

    it('should apply different thresholds for different vehicle types', () => {
      const twoWheeler = createVehicle('2W', 68);
      const fourWheeler = createVehicle('4W', 80); // Well above 4W threshold + warning
      const parcel = createParcel('MEDIUM');

      const twoWheelerResult = constraint.evaluate(twoWheeler, parcel);
      const fourWheelerResult = constraint.evaluate(fourWheeler, parcel);

      expect(twoWheelerResult.status).toBe('FAIL'); // Below 70 for 2W
      expect(fourWheelerResult.status).toBe('PASS'); // Above 65 + warning for 4W
    });
  });

  describe('Parcel priority requirements', () => {
    it('should apply higher trust score requirement for critical parcels', () => {
      const vehicle = createVehicle('4W', 80);
      const criticalParcel = createParcel('CRITICAL');
      const normalParcel = createParcel('MEDIUM');

      const criticalResult = constraint.evaluate(vehicle, criticalParcel);
      const normalResult = constraint.evaluate(vehicle, normalParcel);

      expect(criticalResult.status).toBe('FAIL'); // Below 85 for critical
      expect(normalResult.status).toBe('PASS'); // Above 65 for normal
    });

    it('should pass when vehicle meets critical parcel trust score requirement', () => {
      const vehicle = createVehicle('4W', 95); // Well above critical threshold + warning
      const parcel = createParcel('CRITICAL');

      const result = constraint.evaluate(vehicle, parcel);

      expect(result.status).toBe('PASS');
    });
  });

  describe('Warning status', () => {
    it('should return warning when trust score is above minimum but below warning threshold', () => {
      const vehicle = createVehicle('2W', 72); // Above 70 but below 80 (70 + 10)
      const parcel = createParcel('MEDIUM');

      const result = constraint.evaluate(vehicle, parcel);

      expect(result.status).toBe('WARNING');
      expect(result.message).toContain('warning');
    });

    it('should return pass when trust score is above warning threshold', () => {
      const vehicle = createVehicle('2W', 85);
      const parcel = createParcel('MEDIUM');

      const result = constraint.evaluate(vehicle, parcel);

      expect(result.status).toBe('PASS');
    });
  });

  describe('Configuration validation', () => {
    it('should validate trust score ranges', () => {
      expect(() => {
        TrustScoreConstraint.validateConfig({
          ...config,
          minTrustScore: -10,
        });
      }).toThrow('minTrustScore must be between 0 and 100');

      expect(() => {
        TrustScoreConstraint.validateConfig({
          ...config,
          minTrustScore: 150,
        });
      }).toThrow('minTrustScore must be between 0 and 100');
    });

    it('should validate warning threshold', () => {
      expect(() => {
        TrustScoreConstraint.validateConfig({
          ...config,
          warningThreshold: -5,
        });
      }).toThrow('warningThreshold must be non-negative');
    });
  });
});