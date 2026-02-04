import { CapacityTrackingService } from './capacity-tracking.service';
import { Vehicle, VehicleCapacity, Parcel } from '@thuranth/shared-types';

// Mock Redis
const mockRedisClient = {
  connect: jest.fn().mockResolvedValue(undefined),
  on: jest.fn(),
  hGetAll: jest.fn(),
  hSet: jest.fn().mockResolvedValue(undefined),
  expire: jest.fn().mockResolvedValue(undefined),
  set: jest.fn().mockResolvedValue(undefined),
  get: jest.fn(),
  lPush: jest.fn().mockResolvedValue(undefined),
  lTrim: jest.fn().mockResolvedValue(undefined),
  lRange: jest.fn().mockResolvedValue([]),
  xAdd: jest.fn().mockResolvedValue(undefined),
  quit: jest.fn().mockResolvedValue(undefined)
};

jest.mock('redis', () => ({
  createClient: jest.fn(() => mockRedisClient)
}));

describe('CapacityTrackingService', () => {
  let service: CapacityTrackingService;

  const mockVehicle: Vehicle = {
    id: 'vehicle-1',
    driverId: 'driver-1',
    partnerId: 'partner-1',
    type: '2W',
    licensePlate: 'ABC123',
    capacity: {
      maxWeight: 50,
      maxVolume: 100000,
      currentWeight: 20,
      currentVolume: 40000
    },
    currentLocation: { latitude: 12.9716, longitude: 77.5946 },
    status: 'ACTIVE',
    currentRoute: {
      waypoints: [{ latitude: 12.9716, longitude: 77.5946 }],
      estimatedDuration: 60,
      estimatedDistance: 10,
      lastUpdated: new Date()
    },
    assignedParcels: [],
    trustScore: 85,
    lastLocationUpdate: new Date(),
    createdAt: new Date(),
    updatedAt: new Date()
  };

  const mockParcel: Parcel = {
    id: 'parcel-1',
    trackingNumber: 'TRK001',
    senderId: 'sender-1',
    recipientId: 'recipient-1',
    pickupLocation: {
      street: '123 Main St',
      city: 'Bangalore',
      state: 'Karnataka',
      postalCode: '560001',
      country: 'India',
      coordinates: { latitude: 12.9716, longitude: 77.5946 }
    },
    deliveryLocation: {
      street: '456 Oak St',
      city: 'Bangalore',
      state: 'Karnataka',
      postalCode: '560002',
      country: 'India',
      coordinates: { latitude: 12.9800, longitude: 77.6000 }
    },
    dimensions: { length: 20, width: 15, height: 10 },
    weight: 5,
    slaDeadline: new Date(Date.now() + 2 * 60 * 60 * 1000),
    priority: 'MEDIUM',
    status: 'PENDING',
    custodyHistory: [],
    createdAt: new Date(),
    updatedAt: new Date()
  };

  beforeEach(async () => {
    // Reset mocks
    jest.clearAllMocks();
    
    service = new CapacityTrackingService();
    
    // Wait for Redis initialization
    await new Promise(resolve => setTimeout(resolve, 100));
  });

  afterEach(async () => {
    await service.onModuleDestroy();
  });

  describe('updateVehicleCapacity', () => {
    it('should update vehicle capacity and recalculate eligibility', async () => {
      // Mock current capacity retrieval
      mockRedisClient.hGetAll.mockResolvedValue({
        maxWeight: '50',
        maxVolume: '100000',
        currentWeight: '20',
        currentVolume: '40000'
      });

      const update = {
        vehicleId: 'vehicle-1',
        capacityChange: {
          weightDelta: 5,
          volumeDelta: 3000
        },
        reason: 'PARCEL_PICKUP' as const,
        parcelId: 'parcel-1',
        timestamp: new Date(),
        updatedBy: 'driver-1'
      };

      const result = await service.updateVehicleCapacity('vehicle-1', update, mockVehicle);

      expect(result).toBeDefined();
      expect(result.vehicleId).toBe('vehicle-1');
      expect(result.newCapacity.currentWeight).toBe(25); // 20 + 5
      expect(result.newCapacity.currentVolume).toBe(43000); // 40000 + 3000
      expect(mockRedisClient.hSet).toHaveBeenCalled();
    });

    it('should throw error when weight capacity is exceeded', async () => {
      mockRedisClient.hGetAll.mockResolvedValue({
        maxWeight: '50',
        maxVolume: '100000',
        currentWeight: '45',
        currentVolume: '40000'
      });

      const update = {
        vehicleId: 'vehicle-1',
        capacityChange: {
          weightDelta: 10, // Would exceed 50kg limit
          volumeDelta: 1000
        },
        reason: 'PARCEL_PICKUP' as const,
        timestamp: new Date(),
        updatedBy: 'driver-1'
      };

      await expect(service.updateVehicleCapacity('vehicle-1', update, mockVehicle))
        .rejects.toThrow('Weight capacity exceeded');
    });

    it('should throw error when volume capacity is exceeded', async () => {
      mockRedisClient.hGetAll.mockResolvedValue({
        maxWeight: '50',
        maxVolume: '100000',
        currentWeight: '20',
        currentVolume: '95000'
      });

      const update = {
        vehicleId: 'vehicle-1',
        capacityChange: {
          weightDelta: 5,
          volumeDelta: 10000 // Would exceed 100000cm³ limit
        },
        reason: 'PARCEL_PICKUP' as const,
        timestamp: new Date(),
        updatedBy: 'driver-1'
      };

      await expect(service.updateVehicleCapacity('vehicle-1', update, mockVehicle))
        .rejects.toThrow('Volume capacity exceeded');
    });

    it('should handle negative capacity changes (deliveries)', async () => {
      mockRedisClient.hGetAll.mockResolvedValue({
        maxWeight: '50',
        maxVolume: '100000',
        currentWeight: '30',
        currentVolume: '50000'
      });

      const update = {
        vehicleId: 'vehicle-1',
        capacityChange: {
          weightDelta: -5, // Delivery removes weight
          volumeDelta: -3000 // Delivery removes volume
        },
        reason: 'PARCEL_DELIVERY' as const,
        parcelId: 'parcel-1',
        timestamp: new Date(),
        updatedBy: 'driver-1'
      };

      const result = await service.updateVehicleCapacity('vehicle-1', update, mockVehicle);

      expect(result.newCapacity.currentWeight).toBe(25); // 30 - 5
      expect(result.newCapacity.currentVolume).toBe(47000); // 50000 - 3000
    });
  });

  describe('getVehicleEligibilityStatus', () => {
    it('should return eligibility status from cache', async () => {
      mockRedisClient.hGetAll.mockResolvedValue({
        isEligible: 'true',
        availableWeight: '25.5',
        availableVolume: '51000',
        maxWeight: '50',
        maxVolume: '100000',
        capacityBuffer: '0.15',
        lastUpdated: new Date().toISOString()
      });

      const status = await service.getVehicleEligibilityStatus('vehicle-1');

      expect(status).toBeDefined();
      expect(status!.isEligible).toBe(true);
      expect(status!.availableCapacity.weight).toBe(25.5);
      expect(status!.availableCapacity.volume).toBe(51000);
    });

    it('should return null when no eligibility data exists', async () => {
      mockRedisClient.hGetAll.mockResolvedValue({});

      const status = await service.getVehicleEligibilityStatus('vehicle-1');

      expect(status).toBeNull();
    });
  });

  describe('recordParcelPickup', () => {
    it('should record parcel pickup and update capacity', async () => {
      mockRedisClient.hGetAll.mockResolvedValue({
        maxWeight: '50',
        maxVolume: '100000',
        currentWeight: '20',
        currentVolume: '40000'
      });

      const result = await service.recordParcelPickup('vehicle-1', mockParcel, 'driver-1');

      expect(result).toBeDefined();
      expect(result.update.reason).toBe('PARCEL_PICKUP');
      expect(result.update.parcelId).toBe('parcel-1');
      expect(result.update.capacityChange.weightDelta).toBe(5); // parcel weight
      expect(result.update.capacityChange.volumeDelta).toBe(3000); // 20*15*10
    });
  });

  describe('recordParcelDelivery', () => {
    it('should record parcel delivery and reduce capacity', async () => {
      mockRedisClient.hGetAll.mockResolvedValue({
        maxWeight: '50',
        maxVolume: '100000',
        currentWeight: '25',
        currentVolume: '43000'
      });

      const result = await service.recordParcelDelivery('vehicle-1', mockParcel, 'driver-1');

      expect(result).toBeDefined();
      expect(result.update.reason).toBe('PARCEL_DELIVERY');
      expect(result.update.parcelId).toBe('parcel-1');
      expect(result.update.capacityChange.weightDelta).toBe(-5); // negative for delivery
      expect(result.update.capacityChange.volumeDelta).toBe(-3000); // negative for delivery
    });
  });

  describe('adjustCapacity', () => {
    it('should allow manual capacity adjustments', async () => {
      mockRedisClient.hGetAll.mockResolvedValue({
        maxWeight: '50',
        maxVolume: '100000',
        currentWeight: '20',
        currentVolume: '40000'
      });

      const result = await service.adjustCapacity('vehicle-1', 2, 1000, 'admin-1', 'Calibration adjustment');

      expect(result).toBeDefined();
      expect(result.update.reason).toBe('MANUAL_ADJUSTMENT');
      expect(result.update.updatedBy).toBe('admin-1');
      expect(result.update.capacityChange.weightDelta).toBe(2);
      expect(result.update.capacityChange.volumeDelta).toBe(1000);
    });
  });

  describe('getVehicleAuditLogs', () => {
    it('should return audit logs for a vehicle', async () => {
      const mockAuditLog = {
        id: 'audit-1',
        vehicleId: 'vehicle-1',
        previousCapacity: { maxWeight: 50, maxVolume: 100000, currentWeight: 20, currentVolume: 40000 },
        newCapacity: { maxWeight: 50, maxVolume: 100000, currentWeight: 25, currentVolume: 43000 },
        update: {
          vehicleId: 'vehicle-1',
          capacityChange: { weightDelta: 5, volumeDelta: 3000 },
          reason: 'PARCEL_PICKUP',
          timestamp: new Date(),
          updatedBy: 'driver-1'
        },
        eligibilityImpact: { wasEligible: true, isEligible: true, affectedParcels: [] }
      };

      mockRedisClient.lRange.mockResolvedValue(['audit-1']);
      mockRedisClient.get.mockResolvedValue(JSON.stringify(mockAuditLog));

      const logs = await service.getVehicleAuditLogs('vehicle-1');

      expect(logs).toHaveLength(1);
      expect(logs[0].id).toBe('audit-1');
      expect(logs[0].vehicleId).toBe('vehicle-1');
    });

    it('should return empty array when no audit logs exist', async () => {
      mockRedisClient.lRange.mockResolvedValue([]);

      const logs = await service.getVehicleAuditLogs('vehicle-1');

      expect(logs).toHaveLength(0);
    });
  });

  describe('error handling', () => {
    it('should handle Redis connection errors gracefully', async () => {
      mockRedisClient.hGetAll.mockRejectedValue(new Error('Redis connection failed'));

      await expect(service.updateVehicleCapacity('vehicle-1', {
        vehicleId: 'vehicle-1',
        capacityChange: { weightDelta: 5, volumeDelta: 1000 },
        reason: 'PARCEL_PICKUP',
        timestamp: new Date(),
        updatedBy: 'driver-1'
      })).rejects.toThrow();
    });

    it('should handle missing vehicle data', async () => {
      mockRedisClient.hGetAll.mockResolvedValue({});

      await expect(service.updateVehicleCapacity('vehicle-1', {
        vehicleId: 'vehicle-1',
        capacityChange: { weightDelta: 5, volumeDelta: 1000 },
        reason: 'PARCEL_PICKUP',
        timestamp: new Date(),
        updatedBy: 'driver-1'
      })).rejects.toThrow('No capacity data found');
    });
  });
});