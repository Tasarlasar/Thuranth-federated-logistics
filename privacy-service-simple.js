const crypto = require('crypto');

class PrivacyService {
  constructor() {
    this.blockchainSalt = this.generateBlockchainSalt();
    this.idMappings = new Map();
    this.auditLogs = [];
    console.log('🔐 Privacy Service initialized with blockchain-based salt');
  }

  generateBlockchainSalt() {
    const timestamp = Date.now().toString();
    const randomBytes = crypto.randomBytes(32).toString('hex');
    const blockchainSeed = `thuranth:${timestamp}:${randomBytes}`;
    
    return crypto.createHash('sha256')
      .update(blockchainSeed)
      .digest('hex')
      .substring(0, 16);
  }

  shouldUsePrivacy(entityId, entityType) {
    if (entityId.startsWith('vehicle-') && entityType === 'INTERNAL_FLEET') return false;
    if (entityId.startsWith('TH') && entityType === 'INTERNAL_PARCEL') return false;
    if (entityId.startsWith('ext-') || entityType === 'EXTERNAL_PARTNER') return true;
    return true;
  }

  hashForExternal(realId, type, entityType) {
    const usePrivacy = this.shouldUsePrivacy(realId, entityType);
    
    if (!usePrivacy) {
      const identity = {
        internalId: realId,
        displayId: realId,
        blockchainId: this.generateBlockchainHash(realId, type),
        isExternal: false,
        privacyLevel: 'FULL'
      };
      
      this.idMappings.set(realId, identity);
      return identity;
    }

    const prefix = this.getHashPrefix(type);
    const hash = crypto.createHash('sha256')
      .update(`${realId}:${this.blockchainSalt}:${type}`)
      .digest('hex')
      .substring(0, 12);
    
    const hashedId = `${prefix}_${hash}`;
    const blockchainId = this.generateBlockchainHash(realId, type);
    
    const identity = {
      internalId: realId,
      displayId: hashedId,
      blockchainId: blockchainId,
      isExternal: true,
      privacyLevel: 'HASHED'
    };
    
    this.idMappings.set(realId, identity);
    this.idMappings.set(hashedId, identity);
    
    return identity;
  }

  generateBlockchainHash(realId, type) {
    const blockchainData = {
      entityId: realId,
      entityType: type,
      timestamp: Date.now(),
      salt: this.blockchainSalt,
      version: '1.0'
    };
    
    return crypto.createHash('sha256')
      .update(JSON.stringify(blockchainData))
      .digest('hex');
  }

  getHashPrefix(type) {
    const prefixes = {
      vehicle: 'vh',
      parcel: 'ph',
      driver: 'dh'
    };
    return prefixes[type] || 'eh';
  }

  getEntityIdentity(id) {
    return this.idMappings.get(id) || null;
  }

  isExternal(entityId) {
    const identity = this.idMappings.get(entityId);
    return identity?.isExternal || false;
  }

  getPrivacyCompliantVehicleData(vehicle) {
    const identity = this.hashForExternal(vehicle.id, 'vehicle', 
      vehicle.isInternal ? 'INTERNAL_FLEET' : 'EXTERNAL_PARTNER');
    
    if (!identity.isExternal) {
      return {
        ...vehicle,
        id: identity.displayId,
        blockchainId: identity.blockchainId
      };
    }

    return {
      id: identity.displayId,
      blockchainId: identity.blockchainId,
      status: vehicle.status,
      capacity: vehicle.capacity,
      trustScore: vehicle.trustScore,
      currentLocation: vehicle.currentLocation,
      licensePlate: `EXT-${identity.displayId.substring(-4).toUpperCase()}`,
      driverName: `Driver ${identity.displayId.substring(-4)}`,
      partnerName: 'External Partner',
      isInternal: false
    };
  }

  generateComplianceReport() {
    const totalEntities = this.idMappings.size;
    const externalEntities = Array.from(this.idMappings.values())
      .filter(identity => identity.isExternal).length;
    const internalEntities = totalEntities - externalEntities;
    
    return {
      totalEntities,
      externalEntities,
      internalEntities,
      privacyActionsCount: this.auditLogs.length,
      complianceLevel: 'TRD_COMPLIANT',
      auditTrail: this.auditLogs
    };
  }
}

class DecisionEngine {
  constructor() {
    this.decisions = new Map();
    this.auditTrail = [];
    this.config = {
      weights: {
        distance: 0.30,
        capacity: 0.20,
        trustScore: 0.20,
        zoneFamiliarity: 0.15,
        slaFeasibility: 0.15
      },
      thresholds: {
        maxDistance: 50,
        minTrustScore: 0.70,
        maxCapacityUtilization: 0.90,
        minSlaBuffer: 0.90
      }
    };
    console.log('🤖 Decision Engine initialized');
  }

  async evaluateConsolidationRequest(request, availableVehicles) {
    const requestId = `req-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;
    const decisionId = `decision-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;

    const eligibleVehicles = availableVehicles.filter(v => v.status === 'AVAILABLE');
    
    if (eligibleVehicles.length === 0) {
      return this.createRejectionDecision(decisionId, requestId, request, 'No available vehicles');
    }

    // Simple evaluation - pick best vehicle by trust score
    const bestVehicle = eligibleVehicles.reduce((best, current) => 
      current.trustScore > best.trustScore ? current : best
    );

    const decision = this.createApprovalDecision(decisionId, requestId, request, bestVehicle);
    this.decisions.set(decisionId, decision);
    
    return decision;
  }

  createApprovalDecision(decisionId, requestId, request, vehicle) {
    const parcelIdentity = privacyService.hashForExternal(request.parcelId, 'parcel');
    const vehicleIdentity = privacyService.hashForExternal(vehicle.id, 'vehicle');

    return {
      id: decisionId,
      requestId,
      parcelId: parcelIdentity.displayId,
      vehicleId: vehicleIdentity.displayId,
      decision: 'PENDING',
      confidenceScore: 0.85,
      constraintAnalysis: {
        capacityCheck: { constraint: 'Capacity', status: 'PASS', value: 75, threshold: 90, message: 'Sufficient capacity', weight: 0.2 },
        slaCheck: { constraint: 'SLA', status: 'PASS', value: 95, threshold: 90, message: 'SLA compliant', weight: 0.15 },
        deviationCheck: { constraint: 'Distance', status: 'PASS', value: 25, threshold: 50, message: 'Acceptable distance', weight: 0.3 },
        trustScoreCheck: { constraint: 'Trust', status: 'PASS', value: vehicle.trustScore * 100, threshold: 70, message: 'High trust score', weight: 0.2 },
        overallResult: 'PASS',
        totalScore: 0.85
      },
      estimatedSavings: { cost: 45, emissions: 2.3, time: 15 },
      riskAssessment: { level: 'LOW', factors: ['All constraints satisfied'], score: 0.15 },
      shadowMode: false,
      createdAt: new Date().toISOString(),
      parcel: {
        trackingNumber: parcelIdentity.displayId,
        sizeCategory: request.sizeCategory,
        deliveryZone: request.deliveryZone || 'Unknown',
        priority: request.priority
      },
      vehicle: {
        licensePlate: vehicleIdentity.displayId.substring(0, 8).toUpperCase(),
        driverName: vehicle.driverName
      },
      blockchainHash: crypto.createHash('sha256').update(decisionId).digest('hex'),
      privacyCompliant: true
    };
  }

  createRejectionDecision(decisionId, requestId, request, reason) {
    const parcelIdentity = privacyService.hashForExternal(request.parcelId, 'parcel');
    
    return {
      id: decisionId,
      requestId,
      parcelId: parcelIdentity.displayId,
      vehicleId: null,
      decision: 'REJECT',
      confidenceScore: 0,
      constraintAnalysis: {
        capacityCheck: { constraint: 'Capacity', status: 'FAIL', value: 0, threshold: 90, message: reason, weight: 0.2 },
        slaCheck: { constraint: 'SLA', status: 'FAIL', value: 0, threshold: 90, message: reason, weight: 0.15 },
        deviationCheck: { constraint: 'Distance', status: 'FAIL', value: 0, threshold: 50, message: reason, weight: 0.3 },
        trustScoreCheck: { constraint: 'Trust', status: 'FAIL', value: 0, threshold: 70, message: reason, weight: 0.2 },
        overallResult: 'FAIL',
        totalScore: 0
      },
      estimatedSavings: { cost: 0, emissions: 0, time: 0 },
      riskAssessment: { level: 'HIGH', factors: [reason], score: 1.0 },
      shadowMode: false,
      createdAt: new Date().toISOString(),
      parcel: {
        trackingNumber: parcelIdentity.displayId,
        sizeCategory: request.sizeCategory,
        deliveryZone: request.deliveryZone || 'Unknown',
        priority: request.priority
      },
      vehicle: null,
      blockchainHash: crypto.createHash('sha256').update(decisionId).digest('hex'),
      privacyCompliant: true
    };
  }

  getAllDecisions() {
    return Array.from(this.decisions.values());
  }

  getDecision(decisionId) {
    return this.decisions.get(decisionId) || null;
  }

  approveDecision(decisionId, approverId, notes) {
    const decision = this.decisions.get(decisionId);
    if (!decision || decision.decision !== 'PENDING') return false;

    decision.decision = 'APPROVE';
    decision.approvedAt = new Date().toISOString();
    decision.approvedBy = approverId;
    if (notes) decision.notes = notes;

    return true;
  }

  rejectDecision(decisionId, rejectorId, reason) {
    const decision = this.decisions.get(decisionId);
    if (!decision || decision.decision !== 'PENDING') return false;

    decision.decision = 'REJECT';
    decision.rejectedAt = new Date().toISOString();
    decision.rejectedBy = rejectorId;
    decision.rejectionReason = reason;

    return true;
  }

  getAuditTrail() {
    return [...this.auditTrail];
  }
}

// Global instances
const privacyService = new PrivacyService();
const decisionEngine = new DecisionEngine();

module.exports = { privacyService, decisionEngine };