import { privacyService, EntityIdentity } from './privacy-service';
import { calculateDistance } from './geo-utils';
import crypto from 'crypto';

export interface ConsolidationRequest {
  parcelId: string;
  pickupLocation: GeoLocation;
  deliveryLocation: GeoLocation;
  weight: number;
  volume: number;
  slaDeadline: Date;
  priority: 'STANDARD' | 'EXPRESS' | 'URGENT';
  sizeCategory: 'SMALL' | 'MEDIUM' | 'LARGE';
  specialHandling?: {
    fragile?: boolean;
    cod?: boolean;
    signatureRequired?: boolean;
  };
}

export interface GeoLocation {
  lat: number;
  lng: number;
  address?: string;
}

export interface VehicleCandidate {
  id: string;
  driverId: string;
  driverName: string;
  currentLocation: GeoLocation;
  capacity: { weight: number; volume: number };
  currentLoad: { weight: number; volume: number };
  trustScore: number;
  zoneFamiliarity: string[];
  status: 'AVAILABLE' | 'BUSY' | 'OFFLINE';
  deliveryHistory: {
    totalDeliveries: number;
    onTimeRate: number;
    customerRating: number;
  };
  isInternal?: boolean;
}

export interface ConstraintResult {
  constraint: string;
  status: 'PASS' | 'FAIL' | 'WARNING';
  value: number;
  threshold: number;
  message: string;
  weight: number;
}

export interface ConstraintAnalysis {
  capacityCheck: ConstraintResult;
  slaCheck: ConstraintResult;
  deviationCheck: ConstraintResult;
  trustScoreCheck: ConstraintResult;
  overallResult: 'PASS' | 'FAIL';
  totalScore: number;
}

export interface ConsolidationDecision {
  id: string;
  requestId: string;
  parcelId: string;
  vehicleId: string | null;
  decision: 'PENDING' | 'APPROVE' | 'REJECT';
  confidenceScore: number;
  constraintAnalysis: ConstraintAnalysis;
  estimatedSavings: {
    cost: number;
    emissions: number;
    time: number;
  };
  riskAssessment: {
    level: 'VERY_LOW' | 'LOW' | 'MEDIUM' | 'HIGH' | 'VERY_HIGH';
    factors: string[];
    score: number;
  };
  shadowMode: boolean;
  createdAt: string;
  approvedAt?: string;
  rejectedAt?: string;
  approvedBy?: string;
  rejectedBy?: string;
  rejectionReason?: string;
  notes?: string;
  parcel?: {
    trackingNumber: string;
    sizeCategory: string;
    deliveryZone: string;
    priority: string;
  };
  vehicle?: {
    licensePlate: string;
    driverName: string;
  } | null;
  blockchainHash?: string;
  privacyCompliant: boolean;
}

export interface DecisionEngineConfig {
  weights: {
    distance: number;
    capacity: number;
    trustScore: number;
    zoneFamiliarity: number;
    slaFeasibility: number;
  };
  thresholds: {
    maxDistance: number;
    minTrustScore: number;
    maxCapacityUtilization: number;
    minSlaBuffer: number;
  };
  shadowMode: boolean;
  privacyEnabled: boolean;
}

export class DecisionEngine {
  private config: DecisionEngineConfig;
  private decisions: Map<string, ConsolidationDecision> = new Map();
  private auditTrail: Array<{
    timestamp: Date;
    action: string;
    decisionId: string;
    details: any;
  }> = [];

  constructor(config?: Partial<DecisionEngineConfig>) {
    this.config = {
      weights: {
        distance: 0.30,
        capacity: 0.20,
        trustScore: 0.20,
        zoneFamiliarity: 0.15,
        slaFeasibility: 0.15
      },
      thresholds: {
        maxDistance: 50, // km
        minTrustScore: 0.70,
        maxCapacityUtilization: 0.90,
        minSlaBuffer: 0.90 // 90% confidence for SLA
      },
      shadowMode: false,
      privacyEnabled: true,
      ...config
    };

    console.log('🤖 Decision Engine initialized with TRD-compliant privacy settings');
  }

  /**
   * Main entry point: Evaluate consolidation request
   */
  async evaluateConsolidationRequest(
    request: ConsolidationRequest,
    availableVehicles: VehicleCandidate[]
  ): Promise<ConsolidationDecision> {
    const requestId = this.generateRequestId();
    const decisionId = this.generateDecisionId();

    console.log(`🔍 Evaluating consolidation request ${requestId} for parcel ${request.parcelId}`);

    // Filter available vehicles
    const eligibleVehicles = availableVehicles.filter(v => v.status === 'AVAILABLE');
    
    if (eligibleVehicles.length === 0) {
      return this.createRejectionDecision(
        decisionId,
        requestId,
        request,
        null,
        'No available vehicles found'
      );
    }

    // Evaluate each vehicle
    const evaluations = await Promise.all(
      eligibleVehicles.map(vehicle => this.evaluateVehicleCandidate(request, vehicle))
    );

    // Find best candidate
    const viableCandidates = evaluations.filter(eval => eval.constraintAnalysis.overallResult === 'PASS');
    
    if (viableCandidates.length === 0) {
      return this.createRejectionDecision(
        decisionId,
        requestId,
        request,
        null,
        'No vehicles meet all constraints'
      );
    }

    // Select best candidate by confidence score
    const bestCandidate = viableCandidates.reduce((best, current) => 
      current.confidenceScore > best.confidenceScore ? current : best
    );

    // Create approval decision
    const decision = this.createApprovalDecision(
      decisionId,
      requestId,
      request,
      bestCandidate
    );

    // Store decision
    this.decisions.set(decisionId, decision);
    this.auditLog('DECISION_CREATED', decisionId, { request, bestCandidate });

    console.log(`✅ Decision ${decisionId}: ${decision.decision} (confidence: ${Math.round(decision.confidenceScore * 100)}%)`);

    return decision;
  }

  /**
   * Evaluate individual vehicle candidate
   */
  private async evaluateVehicleCandidate(
    request: ConsolidationRequest,
    vehicle: VehicleCandidate
  ): Promise<{
    vehicleId: string;
    confidenceScore: number;
    constraintAnalysis: ConstraintAnalysis;
    estimatedSavings: any;
    riskAssessment: any;
  }> {
    // Distance constraint
    const distance = calculateDistance(
      vehicle.currentLocation,
      request.pickupLocation
    );
    const distanceScore = Math.max(0, 1 - (distance / this.config.thresholds.maxDistance));
    const distanceCheck: ConstraintResult = {
      constraint: 'Distance',
      status: distance <= this.config.thresholds.maxDistance ? 'PASS' : 'FAIL',
      value: distance,
      threshold: this.config.thresholds.maxDistance,
      message: `${distance.toFixed(1)}km from current location`,
      weight: this.config.weights.distance
    };

    // Capacity constraint
    const requiredWeight = request.weight || this.getDefaultWeight(request.sizeCategory);
    const requiredVolume = this.getDefaultVolume(request.sizeCategory);
    const availableWeight = vehicle.capacity.weight - vehicle.currentLoad.weight;
    const availableVolume = vehicle.capacity.volume - vehicle.currentLoad.volume;
    const capacityUtilization = (vehicle.currentLoad.weight + requiredWeight) / vehicle.capacity.weight;
    
    const capacityScore = (availableWeight >= requiredWeight && availableVolume >= requiredVolume) ? 
      Math.max(0, 1 - capacityUtilization) : 0;
    
    const capacityCheck: ConstraintResult = {
      constraint: 'Capacity',
      status: (availableWeight >= requiredWeight && availableVolume >= requiredVolume && 
               capacityUtilization <= this.config.thresholds.maxCapacityUtilization) ? 'PASS' : 'FAIL',
      value: capacityUtilization * 100,
      threshold: this.config.thresholds.maxCapacityUtilization * 100,
      message: `${Math.round(capacityUtilization * 100)}% utilization after consolidation`,
      weight: this.config.weights.capacity
    };

    // Trust score constraint
    const trustScore = vehicle.trustScore;
    const trustCheck: ConstraintResult = {
      constraint: 'Trust Score',
      status: trustScore >= this.config.thresholds.minTrustScore ? 'PASS' : 'FAIL',
      value: trustScore * 100,
      threshold: this.config.thresholds.minTrustScore * 100,
      message: `Driver trust score: ${Math.round(trustScore * 100)}%`,
      weight: this.config.weights.trustScore
    };

    // Zone familiarity
    const deliveryZone = this.extractZone(request.deliveryLocation.address || '');
    const isFamiliar = vehicle.zoneFamiliarity.includes(deliveryZone);
    const familiarityScore = isFamiliar ? 1 : 0.3;
    const familiarityCheck: ConstraintResult = {
      constraint: 'Zone Familiarity',
      status: isFamiliar ? 'PASS' : 'WARNING',
      value: familiarityScore * 100,
      threshold: 50,
      message: isFamiliar ? `Familiar with ${deliveryZone}` : `Unfamiliar with ${deliveryZone}`,
      weight: this.config.weights.zoneFamiliarity
    };

    // SLA feasibility
    const slaDeadline = new Date(request.slaDeadline);
    const currentTime = new Date();
    const timeAvailable = (slaDeadline.getTime() - currentTime.getTime()) / (1000 * 60 * 60); // hours
    const estimatedDeliveryTime = (distance / 25) + 1; // Assume 25km/h + 1hr handling
    const slaBuffer = timeAvailable / estimatedDeliveryTime;
    const slaScore = Math.min(1, slaBuffer);
    
    const slaCheck: ConstraintResult = {
      constraint: 'SLA Feasibility',
      status: slaBuffer >= this.config.thresholds.minSlaBuffer ? 'PASS' : 'FAIL',
      value: slaBuffer * 100,
      threshold: this.config.thresholds.minSlaBuffer * 100,
      message: `${timeAvailable.toFixed(1)}h available, ${estimatedDeliveryTime.toFixed(1)}h estimated`,
      weight: this.config.weights.slaFeasibility
    };

    // Overall constraint analysis
    const constraints = [distanceCheck, capacityCheck, trustCheck, familiarityCheck, slaCheck];
    const overallResult = constraints.every(c => c.status === 'PASS' || c.status === 'WARNING') ? 'PASS' : 'FAIL';
    
    // Calculate weighted score
    const totalScore = constraints.reduce((sum, constraint) => {
      const normalizedValue = constraint.value / 100;
      return sum + (normalizedValue * constraint.weight);
    }, 0);

    const constraintAnalysis: ConstraintAnalysis = {
      capacityCheck,
      slaCheck,
      deviationCheck: distanceCheck,
      trustScoreCheck: trustCheck,
      overallResult,
      totalScore
    };

    // Estimated savings
    const estimatedSavings = this.calculateEstimatedSavings(distance, request);

    // Risk assessment
    const riskAssessment = this.assessRisk(constraints, vehicle, request);

    return {
      vehicleId: vehicle.id,
      confidenceScore: totalScore,
      constraintAnalysis,
      estimatedSavings,
      riskAssessment
    };
  }

  /**
   * Create approval decision
   */
  private createApprovalDecision(
    decisionId: string,
    requestId: string,
    request: ConsolidationRequest,
    evaluation: any
  ): ConsolidationDecision {
    // Apply privacy protection
    const parcelIdentity = privacyService.hashForExternal(request.parcelId, 'parcel');
    const vehicleIdentity = privacyService.hashForExternal(evaluation.vehicleId, 'vehicle');

    // Generate blockchain hash for immutable record
    const blockchainHash = this.generateBlockchainHash({
      decisionId,
      parcelId: parcelIdentity.blockchainId,
      vehicleId: vehicleIdentity.blockchainId,
      decision: 'PENDING',
      timestamp: new Date().toISOString()
    });

    return {
      id: decisionId,
      requestId,
      parcelId: parcelIdentity.displayId,
      vehicleId: vehicleIdentity.displayId,
      decision: 'PENDING',
      confidenceScore: evaluation.confidenceScore,
      constraintAnalysis: evaluation.constraintAnalysis,
      estimatedSavings: evaluation.estimatedSavings,
      riskAssessment: evaluation.riskAssessment,
      shadowMode: this.config.shadowMode,
      createdAt: new Date().toISOString(),
      parcel: {
        trackingNumber: parcelIdentity.displayId,
        sizeCategory: request.sizeCategory,
        deliveryZone: this.extractZone(request.deliveryLocation.address || ''),
        priority: request.priority
      },
      vehicle: {
        licensePlate: `${vehicleIdentity.displayId.substring(0, 8).toUpperCase()}`,
        driverName: this.getPrivacyCompliantDriverName(evaluation.vehicleId)
      },
      blockchainHash,
      privacyCompliant: true
    };
  }

  /**
   * Create rejection decision
   */
  private createRejectionDecision(
    decisionId: string,
    requestId: string,
    request: ConsolidationRequest,
    evaluation: any,
    reason: string
  ): ConsolidationDecision {
    const parcelIdentity = privacyService.hashForExternal(request.parcelId, 'parcel');
    
    const blockchainHash = this.generateBlockchainHash({
      decisionId,
      parcelId: parcelIdentity.blockchainId,
      vehicleId: null,
      decision: 'REJECT',
      reason,
      timestamp: new Date().toISOString()
    });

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
      shadowMode: this.config.shadowMode,
      createdAt: new Date().toISOString(),
      parcel: {
        trackingNumber: parcelIdentity.displayId,
        sizeCategory: request.sizeCategory,
        deliveryZone: this.extractZone(request.deliveryLocation.address || ''),
        priority: request.priority
      },
      vehicle: null,
      blockchainHash,
      privacyCompliant: true
    };
  }

  /**
   * Helper methods
   */
  private generateRequestId(): string {
    return `req-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;
  }

  private generateDecisionId(): string {
    return `decision-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;
  }

  private generateBlockchainHash(data: any): string {
    return crypto.createHash('sha256')
      .update(JSON.stringify(data))
      .digest('hex');
  }

  private getDefaultWeight(sizeCategory: string): number {
    const weights = { SMALL: 2, MEDIUM: 8, LARGE: 20 };
    return weights[sizeCategory] || 8;
  }

  private getDefaultVolume(sizeCategory: string): number {
    const volumes = { SMALL: 3, MEDIUM: 10, LARGE: 25 };
    return volumes[sizeCategory] || 10;
  }

  private extractZone(address: string): string {
    // Simple zone extraction - in production, use proper geocoding
    const zones = ['Koramangala', 'Whitefield', 'Electronic City', 'Yelahanka', 'BTM Layout', 'HSR Layout'];
    return zones.find(zone => address.includes(zone)) || 'Unknown';
  }

  private calculateEstimatedSavings(distance: number, request: ConsolidationRequest): any {
    // Simplified savings calculation
    const baseCost = 50;
    const costSaving = Math.max(0, baseCost - (distance * 2));
    const emissionSaving = distance * 0.1; // kg CO2
    const timeSaving = Math.max(0, 30 - distance); // minutes
    
    return {
      cost: Math.round(costSaving),
      emissions: Math.round(emissionSaving * 10) / 10,
      time: Math.round(timeSaving)
    };
  }

  private assessRisk(constraints: ConstraintResult[], vehicle: VehicleCandidate, request: ConsolidationRequest): any {
    const failedConstraints = constraints.filter(c => c.status === 'FAIL');
    const warningConstraints = constraints.filter(c => c.status === 'WARNING');
    
    let riskLevel: 'VERY_LOW' | 'LOW' | 'MEDIUM' | 'HIGH' | 'VERY_HIGH';
    let riskScore: number;
    let factors: string[] = [];

    if (failedConstraints.length > 0) {
      riskLevel = 'HIGH';
      riskScore = 0.8;
      factors = failedConstraints.map(c => `${c.constraint} constraint failed`);
    } else if (warningConstraints.length > 1) {
      riskLevel = 'MEDIUM';
      riskScore = 0.4;
      factors = warningConstraints.map(c => `${c.constraint} warning`);
    } else if (warningConstraints.length === 1) {
      riskLevel = 'LOW';
      riskScore = 0.2;
      factors = warningConstraints.map(c => `${c.constraint} warning`);
    } else {
      riskLevel = 'VERY_LOW';
      riskScore = 0.1;
      factors = ['All constraints satisfied'];
    }

    return { level: riskLevel, factors, score: riskScore };
  }

  private getPrivacyCompliantDriverName(vehicleId: string): string {
    // For external drivers, use privacy-compliant naming
    const identity = privacyService.getEntityIdentity(vehicleId);
    if (identity?.isExternal) {
      return `Driver ${identity.displayId.substring(-4)}`;
    }
    return 'Internal Driver'; // For internal fleet
  }

  private auditLog(action: string, decisionId: string, details: any): void {
    this.auditTrail.push({
      timestamp: new Date(),
      action,
      decisionId,
      details
    });
  }

  /**
   * Public methods for decision management
   */
  
  getDecision(decisionId: string): ConsolidationDecision | null {
    return this.decisions.get(decisionId) || null;
  }

  getAllDecisions(): ConsolidationDecision[] {
    return Array.from(this.decisions.values());
  }

  approveDecision(decisionId: string, approverId: string, notes?: string): boolean {
    const decision = this.decisions.get(decisionId);
    if (!decision || decision.decision !== 'PENDING') {
      return false;
    }

    decision.decision = 'APPROVE';
    decision.approvedAt = new Date().toISOString();
    decision.approvedBy = approverId;
    if (notes) decision.notes = notes;

    this.auditLog('DECISION_APPROVED', decisionId, { approverId, notes });
    console.log(`✅ Decision ${decisionId} approved by ${approverId}`);
    
    return true;
  }

  rejectDecision(decisionId: string, rejectorId: string, reason: string): boolean {
    const decision = this.decisions.get(decisionId);
    if (!decision || decision.decision !== 'PENDING') {
      return false;
    }

    decision.decision = 'REJECT';
    decision.rejectedAt = new Date().toISOString();
    decision.rejectedBy = rejectorId;
    decision.rejectionReason = reason;

    this.auditLog('DECISION_REJECTED', decisionId, { rejectorId, reason });
    console.log(`❌ Decision ${decisionId} rejected by ${rejectorId}: ${reason}`);
    
    return true;
  }

  getAuditTrail(): any[] {
    return [...this.auditTrail];
  }

  updateConfig(newConfig: Partial<DecisionEngineConfig>): void {
    this.config = { ...this.config, ...newConfig };
    this.auditLog('CONFIG_UPDATED', 'system', newConfig);
    console.log('⚙️ Decision Engine configuration updated');
  }
}

// Global decision engine instance
export const decisionEngine = new DecisionEngine();