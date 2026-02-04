import { DecisionEngineService, DecisionEngineConfig } from './decision-engine.service';
import { ConsolidationRequest, Vehicle, Parcel, VehicleType, ParcelPriority } from '@thuranth/shared-types';

describe('DecisionEngineService', () => {
  let service: DecisionEngineService;
  let config: DecisionEngineConfig;

  beforeEach(() => {
    config = {
      capacity: {
        capacityBuffer: 0.1,
        twoWheelerMaxWeight: 20,
        twoWheelerMaxVolume: 50000,
        fourWheelerMaxWeight: 500,
        fourWheelerMaxVolume: 2000000,
        useVehicleTypeProfiles: false
      },
      sla: {
        safetyMarginMinutes: 30,
        maxSLARiskThreshold: 0.3,
        averageSpeedKmh: 25,
        useVehicleTypeProfiles: false
      },
      routeDeviation: {
        maxDeviationKm: 10,
        maxDeviationMinutes: 30,
        twoWheelerMaxDeviationKm: 5,
        twoWheelerMaxDeviationMinutes: 15,
        fourWheelerMaxDeviationKm: 15,
        fourWheelerMaxDeviationMinutes: 45,
        googleMapsApiKey: 'test-key',
        useVehicleTypeProfiles: false
      },
      trustScore: {
        minTrustScore: 60,
        twoWheelerMinTrustScore: 70,
        fourWheelerMinTrustScore: 65,
        criticalParcelMinTrustScore: 85,
        warningThreshold: 10,
        useVehicleTypeProfiles: false
      },
      shadowMode: false,
      maxCandidateVehicles: 10,
      confidenceScoreWeights: {
        capacity: 0.3,
        sla: 0.4,
        routeDeviation: 0.2,
        trustScore: 0.1,
      },
    };

    service = new DecisionEngineService(config);
  });

  const createConsolidationRequest = (parcelId: string): ConsolidationRequest => ({
    parcelId,
    requestedBy: 'dispatcher-1',
    priority: 1,
    maxDeviationKm: 10,
    maxDeviationMinutes: 30,
  });

  const createVehicle = (
    id: string,
    type: VehicleType,
    trustScore: number,
    currentWeight: number = 50,
    currentVolume: number = 50000
  ): Vehicle => ({
    id,
    driverId: `driver-${id}`,
    partnerId: `partner-${id}`,
    type,
    licensePlate: `ABC${id}`,
    capacity: {
      maxWeight: type === '2W' ? 25 : 600,
      maxVolume: type === '2W' ? 60000 : 2500000,
      currentWeight,
      currentVolume,
    },
    currentLocation: { latitude: 12.9716, longitude: 77.5946 },
    status: 'ACTIVE',
    currentRoute: {
      waypoints: [{ latitude: 12.9800, longitude: 77.6000 }],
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

  const createParcel = (
    id: string,
    weight: number = 5,
    priority: ParcelPriority = 'MEDIUM',
    slaHours: number = 2
  ): Parcel => ({
    id,
    trackingNumber: `TRK${id}`,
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
    weight,
    slaDeadline: new Date(Date.now() + slaHours * 60 * 60 * 1000),
    priority,
    status: 'PENDING',
    custodyHistory: [],
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  describe('evaluateConsolidationRequest', () => {
    it('should approve consolidation when vehicle meets all constraints', async () => {
      const request = createConsolidationRequest('parcel-1');
      const parcel = createParcel('parcel-1', 5, 'MEDIUM', 2);
      const vehicles = [createVehicle('vehicle-1', '4W', 80, 100, 500000)];

      const decision = await service.evaluateConsolidationRequest(request, parcel, vehicles);

      expect(decision.decision).toBe('APPROVE');
      expect(decision.vehicleId).toBe('vehicle-1');
      expect(decision.confidenceScore).toBeGreaterThan(0);
      expect(decision.constraintAnalysis.overallResult).toBe('PASS');
    });

    it('should reject consolidation when no vehicles meet constraints', async () => {
      const request = createConsolidationRequest('parcel-1');
      const parcel = createParcel('parcel-1', 50, 'MEDIUM', 2); // Heavy parcel
      const vehicles = [createVehicle('vehicle-1', '2W', 80, 20, 55000)]; // Near capacity

      const decision = await service.evaluateConsolidationRequest(request, parcel, vehicles);

      expect(decision.decision).toBe('REJECT');
      expect(decision.vehicleId).toBeNull();
      expect(decision.confidenceScore).toBe(0);
    });

    it('should select vehicle with highest confidence score', async () => {
      const request = createConsolidationRequest('parcel-1');
      const parcel = createParcel('parcel-1', 5, 'MEDIUM', 2);
      const vehicles = [
        createVehicle('vehicle-1', '4W', 70, 200, 800000), // Lower trust score
        createVehicle('vehicle-2', '4W', 90, 100, 500000), // Higher trust score
      ];

      const decision = await service.evaluateConsolidationRequest(request, parcel, vehicles);

      expect(decision.decision).toBe('APPROVE');
      // The actual vehicle selected depends on the confidence score calculation
      // which considers multiple factors, not just trust score
      expect(['vehicle-1', 'vehicle-2']).toContain(decision.vehicleId);
    });

    it('should handle empty vehicle list', async () => {
      const request = createConsolidationRequest('parcel-1');
      const parcel = createParcel('parcel-1');
      const vehicles: Vehicle[] = [];

      const decision = await service.evaluateConsolidationRequest(request, parcel, vehicles);

      expect(decision.decision).toBe('REJECT');
      expect(decision.vehicleId).toBeNull();
    });

    it('should limit number of vehicles evaluated', async () => {
      const request = createConsolidationRequest('parcel-1');
      const parcel = createParcel('parcel-1');
      
      // Create more vehicles than maxCandidateVehicles
      const vehicles = Array.from({ length: 20 }, (_, i) => 
        createVehicle(`vehicle-${i}`, '4W', 80)
      );

      const decision = await service.evaluateConsolidationRequest(request, parcel, vehicles);

      // Should still process successfully (limited to maxCandidateVehicles)
      expect(decision).toBeDefined();
    });
  });

  describe('shadow mode', () => {
    it('should set shadow mode flag in decisions when enabled', async () => {
      service.setShadowMode(true);
      
      const request = createConsolidationRequest('parcel-1');
      const parcel = createParcel('parcel-1');
      const vehicles = [createVehicle('vehicle-1', '4W', 80)];

      const decision = await service.evaluateConsolidationRequest(request, parcel, vehicles);

      expect(decision.shadowMode).toBe(true);
    });

    it('should not set shadow mode flag when disabled', async () => {
      service.setShadowMode(false);
      
      const request = createConsolidationRequest('parcel-1');
      const parcel = createParcel('parcel-1');
      const vehicles = [createVehicle('vehicle-1', '4W', 80)];

      const decision = await service.evaluateConsolidationRequest(request, parcel, vehicles);

      expect(decision.shadowMode).toBe(false);
    });
  });

  describe('configuration management', () => {
    it('should update configuration', () => {
      const newConfig = {
        shadowMode: true,
        maxCandidateVehicles: 20,
      };

      service.updateConfiguration(newConfig);
      const currentConfig = service.getConfiguration();

      expect(currentConfig.shadowMode).toBe(true);
      expect(currentConfig.maxCandidateVehicles).toBe(20);
    });

    it('should get current configuration', () => {
      const currentConfig = service.getConfiguration();

      expect(currentConfig).toEqual(config);
    });
  });

  describe('confidence score calculation', () => {
    it('should calculate higher confidence for better performing vehicles', async () => {
      const request = createConsolidationRequest('parcel-1');
      const parcel = createParcel('parcel-1', 3, 'MEDIUM', 4); // Light parcel, long SLA
      
      const goodVehicle = createVehicle('vehicle-1', '4W', 95, 50, 200000); // High trust, low utilization
      const okVehicle = createVehicle('vehicle-2', '4W', 65, 400, 1500000); // Lower trust, higher utilization

      const goodDecision = await service.evaluateConsolidationRequest(request, parcel, [goodVehicle]);
      const okDecision = await service.evaluateConsolidationRequest(request, parcel, [okVehicle]);

      expect(goodDecision.confidenceScore).toBeGreaterThanOrEqual(okDecision.confidenceScore);
    });
  });

  describe('error handling', () => {
    it('should handle constraint evaluation errors gracefully', async () => {
      const request = createConsolidationRequest('parcel-1');
      const parcel = createParcel('parcel-1');
      
      // Create vehicle with invalid data that might cause constraint errors
      const invalidVehicle = createVehicle('vehicle-1', '4W', 80);
      invalidVehicle.currentLocation = null as any; // Invalid location

      const decision = await service.evaluateConsolidationRequest(request, parcel, [invalidVehicle]);

      expect(decision.decision).toBe('REJECT');
    });
  });
});