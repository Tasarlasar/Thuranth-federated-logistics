import {
  ConsolidationRequest,
  ConsolidationDecision,
  ConstraintAnalysis,
  Vehicle,
  Parcel,
  DecisionType,
  RiskProfile,
  CostSavings,
} from '@thuranth/shared-types';
import {
  CapacityConstraint,
  SLAConstraint,
  RouteDeviationConstraint,
  TrustScoreConstraint,
  CapacityConstraintConfig,
  SLAConstraintConfig,
  RouteDeviationConstraintConfig,
  TrustScoreConstraintConfig,
} from '../constraints';
import {
  recordDecisionProcessing,
  updateActiveVehicles,
  updatePendingDecisions,
  CacheService,
  createCacheService,
} from '@thuranth/shared-utils';

export interface DecisionEngineConfig {
  capacity: CapacityConstraintConfig;
  sla: SLAConstraintConfig;
  routeDeviation: RouteDeviationConstraintConfig;
  trustScore: TrustScoreConstraintConfig;
  shadowMode: boolean;
  maxCandidateVehicles: number;
  confidenceScoreWeights: {
    capacity: number;
    sla: number;
    routeDeviation: number;
    trustScore: number;
  };
}

export interface VehicleEvaluation {
  vehicle: Vehicle;
  constraintAnalysis: ConstraintAnalysis;
  confidenceScore: number;
  riskAssessment: RiskProfile;
  estimatedSavings?: CostSavings;
}

export class DecisionEngineService {
  private readonly logger = console;
  private capacityConstraint: CapacityConstraint;
  private slaConstraint: SLAConstraint;
  private routeDeviationConstraint: RouteDeviationConstraint;
  private trustScoreConstraint: TrustScoreConstraint;
  private cacheService: CacheService;

  constructor(private config: DecisionEngineConfig) {
    this.capacityConstraint = new CapacityConstraint(config.capacity);
    this.slaConstraint = new SLAConstraint(config.sla);
    this.routeDeviationConstraint = new RouteDeviationConstraint(config.routeDeviation);
    this.trustScoreConstraint = new TrustScoreConstraint(config.trustScore);
    
    // Initialize cache service for performance optimization
    this.cacheService = createCacheService({
      defaultTTL: 300, // 5 minutes
      maxMemoryUsage: 50 * 1024 * 1024, // 50MB
      cleanupInterval: 60, // 1 minute
    });
  }

  /**
   * Evaluates a consolidation request and returns the best decision
   * Implements the core decision engine logic per Requirements 1.1, 1.6, 1.7
   */
  async evaluateConsolidationRequest(
    request: ConsolidationRequest,
    parcel: Parcel,
    candidateVehicles: Vehicle[]
  ): Promise<ConsolidationDecision> {
    const startTime = Date.now();
    this.logger.log(`Evaluating consolidation request for parcel ${request.parcelId}`);

    try {
      // Evaluate all candidate vehicles
      const vehicleEvaluations = await this.evaluateAllVehicles(parcel, candidateVehicles);

      // Filter vehicles that pass all constraints
      const viableVehicles = vehicleEvaluations.filter(
        evaluation => evaluation.constraintAnalysis.overallResult === 'PASS'
      );

      // Generate decision based on viable vehicles
      const decision = this.generateDecision(request, viableVehicles);

      // Record metrics
      const duration = (Date.now() - startTime) / 1000;
      const constraintResult = decision.decision === 'APPROVE' ? 'PASS' : 'FAIL';
      recordDecisionProcessing('consolidation', constraintResult, duration);

      this.logger.log(
        `Decision generated for parcel ${request.parcelId}: ${decision.decision} ` +
        `(${viableVehicles.length}/${vehicleEvaluations.length} vehicles viable) in ${duration}s`
      );

      return decision;
    } catch (error) {
      // Record error metrics
      const duration = (Date.now() - startTime) / 1000;
      recordDecisionProcessing('consolidation', 'ERROR', duration);
      
      this.logger.error(`Error evaluating consolidation request: ${error.message}`, error.stack);
      
      // Return rejection decision on error
      return this.createRejectionDecision(request, 'SYSTEM_ERROR', 'Internal system error during evaluation');
    }
  }

  /**
   * Evaluates all candidate vehicles against the parcel
   */
  private async evaluateAllVehicles(parcel: Parcel, vehicles: Vehicle[]): Promise<VehicleEvaluation[]> {
    const evaluations: VehicleEvaluation[] = [];

    // Limit the number of vehicles to evaluate for performance
    const vehiclesToEvaluate = vehicles.slice(0, this.config.maxCandidateVehicles);

    // Use parallel processing for better performance
    const evaluationPromises = vehiclesToEvaluate.map(async (vehicle) => {
      try {
        return await this.evaluateVehicle(vehicle, parcel);
      } catch (error) {
        this.logger.warn(`Failed to evaluate vehicle ${vehicle.id}: ${error.message}`);
        return null;
      }
    });

    const results = await Promise.all(evaluationPromises);
    
    // Filter out failed evaluations
    for (const result of results) {
      if (result) {
        evaluations.push(result);
      }
    }

    return evaluations;
  }

  /**
   * Evaluates a single vehicle against the parcel using all constraints
   */
  private async evaluateVehicle(vehicle: Vehicle, parcel: Parcel): Promise<VehicleEvaluation> {
    // Create cache key for vehicle-parcel combination
    const cacheKey = `vehicle_eval_${vehicle.id}_${parcel.id}_${vehicle.updatedAt?.getTime() || 0}`;
    
    // Try to get cached evaluation
    const cachedEvaluation = await this.cacheService.get<VehicleEvaluation>(cacheKey);
    if (cachedEvaluation) {
      return cachedEvaluation;
    }

    // Evaluate all constraints
    const capacityResult = this.capacityConstraint.evaluate(vehicle, parcel);
    const slaResult = this.slaConstraint.evaluate(vehicle, parcel);
    const routeDeviationResult = await this.routeDeviationConstraint.evaluate(vehicle, parcel);
    const trustScoreResult = this.trustScoreConstraint.evaluate(vehicle, parcel);

    // Create constraint analysis
    const constraintAnalysis: ConstraintAnalysis = {
      capacityCheck: capacityResult,
      slaCheck: slaResult,
      deviationCheck: routeDeviationResult,
      trustScoreCheck: trustScoreResult,
      overallResult: this.determineOverallResult([
        capacityResult,
        slaResult,
        routeDeviationResult,
        trustScoreResult,
      ]),
    };

    // Calculate confidence score
    const confidenceScore = this.calculateConfidenceScore(constraintAnalysis);

    // Calculate risk assessment
    const riskAssessment = this.calculateRiskAssessment(constraintAnalysis);

    // Estimate cost savings (optional)
    const estimatedSavings = this.estimateCostSavings(vehicle, parcel);

    const evaluation: VehicleEvaluation = {
      vehicle,
      constraintAnalysis,
      confidenceScore,
      riskAssessment,
      estimatedSavings,
    };

    // Cache the evaluation for future use (TTL: 5 minutes)
    await this.cacheService.set(cacheKey, evaluation, 300);

    return evaluation;
  }

  /**
   * Determines overall constraint result based on individual constraint results
   */
  private determineOverallResult(results: Array<{ status: 'PASS' | 'FAIL' | 'WARNING' }>): 'PASS' | 'FAIL' {
    // If any constraint fails, overall result is FAIL
    const hasFailure = results.some(result => result.status === 'FAIL');
    return hasFailure ? 'FAIL' : 'PASS';
  }

  /**
   * Calculates confidence score based on constraint results
   * Higher scores indicate better consolidation opportunities
   */
  private calculateConfidenceScore(analysis: ConstraintAnalysis): number {
    const weights = this.config.confidenceScoreWeights;
    
    // Convert constraint results to scores (0-1 scale)
    const capacityScore = this.constraintResultToScore(analysis.capacityCheck);
    const slaScore = this.constraintResultToScore(analysis.slaCheck);
    const deviationScore = this.constraintResultToScore(analysis.deviationCheck);
    const trustScore = this.constraintResultToScore(analysis.trustScoreCheck);

    // Calculate weighted average
    const totalWeight = weights.capacity + weights.sla + weights.routeDeviation + weights.trustScore;
    const weightedScore = (
      capacityScore * weights.capacity +
      slaScore * weights.sla +
      deviationScore * weights.routeDeviation +
      trustScore * weights.trustScore
    ) / totalWeight;

    // Convert to 0-100 scale
    return Math.round(weightedScore * 100);
  }

  /**
   * Converts constraint result to normalized score (0-1)
   */
  private constraintResultToScore(result: { status: string; value: number; threshold: number }): number {
    if (result.status === 'FAIL') {
      return 0;
    }
    
    if (result.status === 'WARNING') {
      return 0.5;
    }

    // For PASS status, calculate score based on how well it performs relative to threshold
    // Lower constraint values (better performance) result in higher scores
    const performance = Math.min(result.value / result.threshold, 1);
    return Math.max(0, 1 - performance + 0.5); // Ensure minimum score of 0.5 for passing constraints
  }

  /**
   * Calculates risk assessment based on constraint analysis
   */
  private calculateRiskAssessment(analysis: ConstraintAnalysis): RiskProfile {
    const capacityRisk = this.calculateConstraintRisk(analysis.capacityCheck);
    const slaRisk = this.calculateConstraintRisk(analysis.slaCheck);
    const routeRisk = this.calculateConstraintRisk(analysis.deviationCheck);
    const trustRisk = this.calculateConstraintRisk(analysis.trustScoreCheck);

    const overallRisk = Math.max(capacityRisk, slaRisk, routeRisk, trustRisk);

    return {
      capacityRisk,
      slaRisk,
      routeRisk,
      trustRisk,
      overallRisk,
    };
  }

  /**
   * Calculates risk score for individual constraint (0-1 scale)
   */
  private calculateConstraintRisk(result: { status: string; value: number; threshold: number }): number {
    if (result.status === 'FAIL') {
      return 1.0; // Maximum risk
    }
    
    if (result.status === 'WARNING') {
      return 0.7; // High risk
    }

    // For PASS status, calculate risk based on proximity to threshold
    const proximityToThreshold = result.value / result.threshold;
    return Math.min(proximityToThreshold * 0.5, 0.5); // Maximum 0.5 risk for passing constraints
  }

  /**
   * Estimates cost savings from consolidation
   */
  private estimateCostSavings(vehicle: Vehicle, parcel: Parcel): CostSavings {
    // Simplified cost savings calculation
    // In a real implementation, this would use more sophisticated algorithms
    
    const baseFuelCost = 50; // Base cost for new vehicle dispatch
    const fuelSavings = baseFuelCost * 0.8; // 80% savings by avoiding new dispatch
    
    const baseTimeCost = 30; // Base time cost in minutes
    const timeSavings = baseTimeCost * 0.6; // 60% time savings
    
    const carbonReduction = 2.5; // kg CO2 saved by avoiding new dispatch
    
    const operationalCost = fuelSavings + (timeSavings * 0.5); // Convert time to cost

    return {
      fuelSavings,
      timeSavings,
      carbonReduction,
      operationalCost,
    };
  }

  /**
   * Generates the final consolidation decision
   */
  private generateDecision(
    request: ConsolidationRequest,
    viableVehicles: VehicleEvaluation[]
  ): ConsolidationDecision {
    if (viableVehicles.length === 0) {
      return this.createRejectionDecision(request, 'NO_VIABLE_VEHICLES', 'No vehicles meet all constraints');
    }

    // Rank vehicles by confidence score
    const rankedVehicles = viableVehicles.sort((a, b) => b.confidenceScore - a.confidenceScore);
    const bestVehicle = rankedVehicles[0];

    return {
      id: this.generateDecisionId(),
      requestId: request.parcelId, // Using parcelId as requestId for now
      parcelId: request.parcelId,
      vehicleId: bestVehicle.vehicle.id,
      decision: 'APPROVE',
      confidenceScore: bestVehicle.confidenceScore,
      constraintAnalysis: bestVehicle.constraintAnalysis,
      estimatedSavings: bestVehicle.estimatedSavings,
      riskAssessment: bestVehicle.riskAssessment,
      shadowMode: this.config.shadowMode,
      createdAt: new Date(),
    };
  }

  /**
   * Creates a rejection decision
   */
  private createRejectionDecision(
    request: ConsolidationRequest,
    reason: string,
    message: string
  ): ConsolidationDecision {
    return {
      id: this.generateDecisionId(),
      requestId: request.parcelId,
      parcelId: request.parcelId,
      vehicleId: null,
      decision: 'REJECT',
      confidenceScore: 0,
      constraintAnalysis: {
        capacityCheck: { constraint: 'CAPACITY', status: 'FAIL', value: 0, threshold: 1, message },
        slaCheck: { constraint: 'SLA_SAFETY', status: 'FAIL', value: 0, threshold: 1, message },
        deviationCheck: { constraint: 'ROUTE_DEVIATION', status: 'FAIL', value: 0, threshold: 1, message },
        trustScoreCheck: { constraint: 'TRUST_SCORE', status: 'FAIL', value: 0, threshold: 1, message },
        overallResult: 'FAIL',
      },
      riskAssessment: {
        capacityRisk: 1,
        slaRisk: 1,
        routeRisk: 1,
        trustRisk: 1,
        overallRisk: 1,
      },
      shadowMode: this.config.shadowMode,
      createdAt: new Date(),
    };
  }

  /**
   * Generates unique decision ID
   */
  private generateDecisionId(): string {
    return `decision_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Updates configuration for dynamic parameter changes
   */
  updateConfiguration(newConfig: Partial<DecisionEngineConfig>): void {
    this.config = { ...this.config, ...newConfig };
    
    // Recreate constraint instances with new configuration
    if (newConfig.capacity) {
      this.capacityConstraint = new CapacityConstraint(newConfig.capacity);
    }
    if (newConfig.sla) {
      this.slaConstraint = new SLAConstraint(newConfig.sla);
    }
    if (newConfig.routeDeviation) {
      this.routeDeviationConstraint = new RouteDeviationConstraint(newConfig.routeDeviation);
    }
    if (newConfig.trustScore) {
      this.trustScoreConstraint = new TrustScoreConstraint(newConfig.trustScore);
    }

    this.logger.log('Decision engine configuration updated');
  }

  /**
   * Gets current configuration
   */
  getConfiguration(): DecisionEngineConfig {
    return { ...this.config };
  }

  /**
   * Enables or disables shadow mode
   */
  setShadowMode(enabled: boolean): void {
    this.config.shadowMode = enabled;
    this.logger.log(`Shadow mode ${enabled ? 'enabled' : 'disabled'}`);
  }

  /**
   * Checks if shadow mode is enabled
   */
  isShadowModeEnabled(): boolean {
    return this.config.shadowMode;
  }
}