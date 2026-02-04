import { Injectable, Logger } from '@nestjs/common';
import {
  TrustScoreUpdate,
  PerformanceEvidence,
  EvidenceType,
} from '@thuranth/shared-types';

@Injectable()
export class EvidenceProcessorService {
  private readonly logger = new Logger(EvidenceProcessorService.name);

  /**
   * Processes raw performance data into structured evidence
   */
  async processEvidence(update: TrustScoreUpdate): Promise<PerformanceEvidence> {
    this.logger.debug(`Processing evidence of type ${update.evidenceType} for partner ${update.partnerId}`);

    // Calculate evidence weight based on type and recency
    const weight = this.calculateEvidenceWeight(update.evidenceType, update.timestamp);

    // Normalize the value based on evidence type
    const normalizedValue = this.normalizeEvidenceValue(update.evidenceType, update.value);

    const evidence: PerformanceEvidence = {
      id: this.generateEvidenceId(),
      type: update.evidenceType,
      value: normalizedValue,
      weight,
      timestamp: update.timestamp,
      description: update.description || this.getDefaultDescription(update.evidenceType),
      source: update.source,
    };

    this.logger.debug(`Processed evidence: ${JSON.stringify(evidence)}`);
    return evidence;
  }

  /**
   * Calculates weight for evidence based on type and recency
   */
  private calculateEvidenceWeight(type: EvidenceType, timestamp: Date): number {
    // Base weights by evidence type
    const baseWeights: Record<EvidenceType, number> = {
      ON_TIME_DELIVERY: 0.4,
      SLA_COMPLIANCE: 0.3,
      ACCEPTANCE_RATE: 0.2,
      COMPLETION_RATE: 0.3,
      CUSTOMER_FEEDBACK: 0.2,
      DAMAGE_RATE: 0.25,
      RESPONSE_TIME: 0.1,
      COMMUNICATION_QUALITY: 0.1,
    };

    const baseWeight = baseWeights[type] || 0.1;

    // Apply recency factor (more recent evidence has higher weight)
    const recencyFactor = this.calculateRecencyFactor(timestamp);

    return baseWeight * recencyFactor;
  }

  /**
   * Calculates recency factor for evidence weighting
   * More recent evidence gets higher weight
   */
  private calculateRecencyFactor(timestamp: Date): number {
    const now = new Date();
    const ageInDays = (now.getTime() - timestamp.getTime()) / (1000 * 60 * 60 * 24);

    // Exponential decay: weight decreases as evidence gets older
    // Evidence older than 30 days has minimal weight
    const decayRate = 0.1; // Adjust this to control how quickly weight decreases
    return Math.exp(-decayRate * ageInDays);
  }

  /**
   * Normalizes evidence values to a 0-100 scale
   */
  private normalizeEvidenceValue(type: EvidenceType, value: number): number {
    switch (type) {
      case 'ON_TIME_DELIVERY':
      case 'SLA_COMPLIANCE':
      case 'ACCEPTANCE_RATE':
      case 'COMPLETION_RATE':
        // These are already percentages (0-100)
        return Math.max(0, Math.min(100, value));

      case 'CUSTOMER_FEEDBACK':
        // Assume feedback is on 1-5 scale, convert to 0-100
        return Math.max(0, Math.min(100, (value - 1) * 25));

      case 'DAMAGE_RATE':
        // Damage rate: lower is better, invert the scale
        // Assume damage rate is percentage, convert to quality score
        return Math.max(0, Math.min(100, 100 - value));

      case 'RESPONSE_TIME':
        // Response time in minutes: lower is better
        // Convert to score where < 5 minutes = 100, > 60 minutes = 0
        const maxResponseTime = 60; // minutes
        const idealResponseTime = 5; // minutes
        
        if (value <= idealResponseTime) return 100;
        if (value >= maxResponseTime) return 0;
        
        return 100 - ((value - idealResponseTime) / (maxResponseTime - idealResponseTime)) * 100;

      case 'COMMUNICATION_QUALITY':
        // Assume this is already on 0-100 scale
        return Math.max(0, Math.min(100, value));

      default:
        this.logger.warn(`Unknown evidence type: ${type}, using raw value`);
        return Math.max(0, Math.min(100, value));
    }
  }

  /**
   * Gets default description for evidence type
   */
  private getDefaultDescription(type: EvidenceType): string {
    const descriptions: Record<EvidenceType, string> = {
      ON_TIME_DELIVERY: 'On-time delivery performance',
      SLA_COMPLIANCE: 'Service level agreement compliance',
      ACCEPTANCE_RATE: 'Consolidation request acceptance rate',
      COMPLETION_RATE: 'Delivery completion rate',
      CUSTOMER_FEEDBACK: 'Customer satisfaction rating',
      DAMAGE_RATE: 'Package damage incident rate',
      RESPONSE_TIME: 'Average response time to requests',
      COMMUNICATION_QUALITY: 'Communication effectiveness rating',
    };

    return descriptions[type] || 'Performance evidence';
  }

  /**
   * Validates evidence data before processing
   */
  validateEvidence(update: TrustScoreUpdate): boolean {
    // Check required fields
    if (!update.partnerId || !update.evidenceType || update.value === undefined) {
      this.logger.error('Invalid evidence update: missing required fields');
      return false;
    }

    // Check timestamp is not in the future
    if (update.timestamp > new Date()) {
      this.logger.error('Invalid evidence update: timestamp is in the future');
      return false;
    }

    // Check value is within reasonable bounds
    if (update.value < 0 || update.value > 1000) {
      this.logger.error('Invalid evidence update: value out of bounds');
      return false;
    }

    return true;
  }

  private generateEvidenceId(): string {
    return `evidence_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}