import { Injectable, Logger } from '@nestjs/common';
import {
  TrustScoreComponents,
  PerformanceEvidence,
  EvidenceType,
} from '@thuranth/shared-types';

export interface ScoreCalculationResult {
  overallScore: number;
  components: TrustScoreComponents;
  evidence: PerformanceEvidence[];
}

@Injectable()
export class ScoreCalculatorService {
  private readonly logger = new Logger(ScoreCalculatorService.name);

  // Component weights (must sum to 1.0)
  private readonly componentWeights = {
    deliveryPerformance: 0.4,
    reliability: 0.3,
    quality: 0.2,
    responsiveness: 0.1,
  };

  /**
   * Calculates trust score based on performance evidence
   * Implements the weighted scoring algorithm from Requirements 5.1, 5.2
   */
  async calculateScore(partnerId: string, evidence: PerformanceEvidence[]): Promise<ScoreCalculationResult> {
    this.logger.debug(`Calculating trust score for partner ${partnerId} with ${evidence.length} evidence items`);

    // Filter evidence to only include recent items (last 90 days)
    const recentEvidence = this.filterRecentEvidence(evidence, 90);

    // Calculate component scores
    const components = this.calculateComponentScores(recentEvidence);

    // Calculate overall weighted score
    const overallScore = this.calculateOverallScore(components);

    this.logger.debug(`Calculated trust score for partner ${partnerId}: ${overallScore}`);

    return {
      overallScore,
      components,
      evidence: recentEvidence,
    };
  }

  /**
   * Calculates individual component scores
   */
  private calculateComponentScores(evidence: PerformanceEvidence[]): TrustScoreComponents {
    return {
      deliveryPerformance: this.calculateDeliveryPerformanceScore(evidence),
      reliability: this.calculateReliabilityScore(evidence),
      quality: this.calculateQualityScore(evidence),
      responsiveness: this.calculateResponsivenessScore(evidence),
    };
  }

  /**
   * Calculates delivery performance score (40% weight)
   * Based on on-time delivery and SLA compliance
   */
  private calculateDeliveryPerformanceScore(evidence: PerformanceEvidence[]): number {
    const relevantEvidence = evidence.filter(e => 
      e.type === 'ON_TIME_DELIVERY' || e.type === 'SLA_COMPLIANCE'
    );

    if (relevantEvidence.length === 0) {
      return 50; // Default neutral score
    }

    // Calculate weighted average
    const weightedSum = relevantEvidence.reduce((sum, e) => sum + (e.value * e.weight), 0);
    const totalWeight = relevantEvidence.reduce((sum, e) => sum + e.weight, 0);

    return totalWeight > 0 ? weightedSum / totalWeight : 50;
  }

  /**
   * Calculates reliability score (30% weight)
   * Based on acceptance rate and completion rate
   */
  private calculateReliabilityScore(evidence: PerformanceEvidence[]): number {
    const relevantEvidence = evidence.filter(e => 
      e.type === 'ACCEPTANCE_RATE' || e.type === 'COMPLETION_RATE'
    );

    if (relevantEvidence.length === 0) {
      return 50; // Default neutral score
    }

    // Calculate weighted average
    const weightedSum = relevantEvidence.reduce((sum, e) => sum + (e.value * e.weight), 0);
    const totalWeight = relevantEvidence.reduce((sum, e) => sum + e.weight, 0);

    return totalWeight > 0 ? weightedSum / totalWeight : 50;
  }

  /**
   * Calculates quality score (20% weight)
   * Based on customer feedback and damage rate
   */
  private calculateQualityScore(evidence: PerformanceEvidence[]): number {
    const relevantEvidence = evidence.filter(e => 
      e.type === 'CUSTOMER_FEEDBACK' || e.type === 'DAMAGE_RATE'
    );

    if (relevantEvidence.length === 0) {
      return 50; // Default neutral score
    }

    // Calculate weighted average
    const weightedSum = relevantEvidence.reduce((sum, e) => sum + (e.value * e.weight), 0);
    const totalWeight = relevantEvidence.reduce((sum, e) => sum + e.weight, 0);

    return totalWeight > 0 ? weightedSum / totalWeight : 50;
  }

  /**
   * Calculates responsiveness score (10% weight)
   * Based on response time and communication quality
   */
  private calculateResponsivenessScore(evidence: PerformanceEvidence[]): number {
    const relevantEvidence = evidence.filter(e => 
      e.type === 'RESPONSE_TIME' || e.type === 'COMMUNICATION_QUALITY'
    );

    if (relevantEvidence.length === 0) {
      return 50; // Default neutral score
    }

    // Calculate weighted average
    const weightedSum = relevantEvidence.reduce((sum, e) => sum + (e.value * e.weight), 0);
    const totalWeight = relevantEvidence.reduce((sum, e) => sum + e.weight, 0);

    return totalWeight > 0 ? weightedSum / totalWeight : 50;
  }

  /**
   * Calculates overall weighted score from component scores
   */
  private calculateOverallScore(components: TrustScoreComponents): number {
    const score = 
      components.deliveryPerformance * this.componentWeights.deliveryPerformance +
      components.reliability * this.componentWeights.reliability +
      components.quality * this.componentWeights.quality +
      components.responsiveness * this.componentWeights.responsiveness;

    // Ensure score is within 0-100 range
    return Math.max(0, Math.min(100, Math.round(score)));
  }

  /**
   * Filters evidence to only include items within the specified number of days
   */
  private filterRecentEvidence(evidence: PerformanceEvidence[], days: number): PerformanceEvidence[] {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);

    return evidence.filter(e => e.timestamp >= cutoffDate);
  }

  /**
   * Calculates score trend based on historical evidence
   */
  calculateScoreTrend(evidence: PerformanceEvidence[]): 'IMPROVING' | 'DECLINING' | 'STABLE' {
    if (evidence.length < 10) {
      return 'STABLE'; // Not enough data for trend analysis
    }

    // Sort evidence by timestamp
    const sortedEvidence = evidence.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());

    // Split into two halves: older and newer
    const midpoint = Math.floor(sortedEvidence.length / 2);
    const olderEvidence = sortedEvidence.slice(0, midpoint);
    const newerEvidence = sortedEvidence.slice(midpoint);

    // Calculate average scores for each half
    const olderScore = this.calculateAverageScore(olderEvidence);
    const newerScore = this.calculateAverageScore(newerEvidence);

    // Determine trend
    const scoreDifference = newerScore - olderScore;
    const significantChangeThreshold = 5; // 5 point change is significant

    if (scoreDifference > significantChangeThreshold) {
      return 'IMPROVING';
    } else if (scoreDifference < -significantChangeThreshold) {
      return 'DECLINING';
    } else {
      return 'STABLE';
    }
  }

  /**
   * Calculates simple average score from evidence
   */
  private calculateAverageScore(evidence: PerformanceEvidence[]): number {
    if (evidence.length === 0) return 50;

    const sum = evidence.reduce((total, e) => total + e.value, 0);
    return sum / evidence.length;
  }

  /**
   * Validates component weights sum to 1.0
   */
  validateComponentWeights(): boolean {
    const sum = Object.values(this.componentWeights).reduce((total, weight) => total + weight, 0);
    const tolerance = 0.001; // Allow small floating point differences
    
    return Math.abs(sum - 1.0) < tolerance;
  }
}