import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import {
  TrustScoreRecord,
  TrustScoreUpdate,
  TrustScoreHistory,
  PerformanceEvidence,
  EvidenceType,
  TrustScoreComponents,
  TrustScoreSnapshot,
} from '@thuranth/shared-types';
import { TrustScoreRepository, PartnerRepository } from '@thuranth/database';
import { EvidenceProcessorService } from './evidence-processor.service';
import { ScoreCalculatorService } from './score-calculator.service';

@Injectable()
export class TrustScoreEngineService {
  private readonly logger = new Logger(TrustScoreEngineService.name);

  constructor(
    private evidenceProcessor: EvidenceProcessorService,
    private scoreCalculator: ScoreCalculatorService,
    private trustScoreRepository: TrustScoreRepository,
    private partnerRepository: PartnerRepository,
  ) {}

  /**
   * Updates trust score based on new performance evidence
   * Implements Requirements 5.1, 5.2, 5.3, 5.4
   */
  async updateTrustScore(update: TrustScoreUpdate): Promise<TrustScoreRecord> {
    this.logger.log(`Processing trust score update for partner ${update.partnerId}`);

    try {
      // Process the new evidence
      const evidence = await this.evidenceProcessor.processEvidence(update);

      // Get current trust score record
      const currentScore = await this.getCurrentTrustScore(update.partnerId);

      // Calculate new score with the additional evidence
      const newScore = await this.scoreCalculator.calculateScore(
        update.partnerId,
        [...(currentScore?.evidence || []), evidence]
      );

      // Create new trust score record
      const trustScoreRecord: TrustScoreRecord = {
        id: this.generateId(),
        partnerId: update.partnerId,
        score: newScore.overallScore,
        components: newScore.components,
        calculatedAt: new Date(),
        validUntil: new Date(Date.now() + 24 * 60 * 60 * 1000), // Valid for 24 hours
        evidence: newScore.evidence,
      };

      // Store the new record
      await this.storeTrustScoreRecord(trustScoreRecord);

      // Check for significant score changes and notify if needed
      await this.checkForSignificantChanges(currentScore, trustScoreRecord);

      this.logger.log(
        `Trust score updated for partner ${update.partnerId}: ${currentScore?.score || 0} -> ${newScore.overallScore}`
      );

      return trustScoreRecord;
    } catch (error) {
      this.logger.error(`Failed to update trust score for partner ${update.partnerId}:`, error);
      throw error;
    }
  }

  /**
   * Gets current trust score for a partner
   */
  async getCurrentTrustScore(partnerId: string): Promise<TrustScoreRecord | null> {
    try {
      return await this.trustScoreRepository.findCurrentByPartner(partnerId);
    } catch (error) {
      this.logger.error(`Failed to get current trust score for partner ${partnerId}:`, error);
      throw error;
    }
  }

  /**
   * Gets trust score history for a partner
   * Implements Requirements 5.5, 5.7
   */
  async getTrustScoreHistory(
    partnerId: string,
    periodStart: Date,
    periodEnd: Date
  ): Promise<TrustScoreHistory> {
    this.logger.log(`Retrieving trust score history for partner ${partnerId}`);

    try {
      // Get historical scores within the period
      const scores = await this.getHistoricalScores(partnerId, periodStart, periodEnd);

      // Calculate trend using repository method
      const trend = await this.trustScoreRepository.calculateTrend(partnerId, 30);

      // Calculate average score
      const averageScore = scores.length > 0 
        ? scores.reduce((sum, score) => sum + score.score, 0) / scores.length 
        : 0;

      return {
        partnerId,
        scores: scores.map(score => ({
          score: score.score,
          components: score.components,
          timestamp: score.calculatedAt,
        })),
        trend,
        averageScore,
        period: {
          start: periodStart,
          end: periodEnd,
        },
      };
    } catch (error) {
      this.logger.error(`Failed to get trust score history for partner ${partnerId}:`, error);
      throw error;
    }
  }

  /**
   * Batch processes multiple trust score updates
   */
  async batchUpdateTrustScores(updates: TrustScoreUpdate[]): Promise<TrustScoreRecord[]> {
    this.logger.log(`Processing batch of ${updates.length} trust score updates`);

    const results: TrustScoreRecord[] = [];

    // Process updates in parallel with concurrency limit
    const concurrencyLimit = 5;
    for (let i = 0; i < updates.length; i += concurrencyLimit) {
      const batch = updates.slice(i, i + concurrencyLimit);
      const batchResults = await Promise.allSettled(
        batch.map(update => this.updateTrustScore(update))
      );

      for (const result of batchResults) {
        if (result.status === 'fulfilled') {
          results.push(result.value);
        } else {
          this.logger.error('Failed to process trust score update:', result.reason);
        }
      }
    }

    this.logger.log(`Completed batch processing: ${results.length}/${updates.length} successful`);
    return results;
  }

  /**
   * Recalculates all trust scores (scheduled job)
   * Runs daily to ensure scores reflect latest evidence
   */
  @Cron(CronExpression.EVERY_DAY_AT_2AM)
  async recalculateAllTrustScores(): Promise<void> {
    this.logger.log('Starting daily trust score recalculation');

    try {
      // Get all active partners
      const partnerIds = await this.getAllActivePartnerIds();

      // Recalculate scores for each partner
      let successCount = 0;
      let errorCount = 0;

      for (const partnerId of partnerIds) {
        try {
          await this.recalculatePartnerTrustScore(partnerId);
          successCount++;
        } catch (error) {
          this.logger.error(`Failed to recalculate trust score for partner ${partnerId}:`, error);
          errorCount++;
        }
      }

      this.logger.log(
        `Daily trust score recalculation completed: ${successCount} successful, ${errorCount} errors`
      );
    } catch (error) {
      this.logger.error('Failed to complete daily trust score recalculation:', error);
    }
  }

  /**
   * Recalculates trust score for a specific partner
   */
  private async recalculatePartnerTrustScore(partnerId: string): Promise<TrustScoreRecord> {
    // Get all evidence for the partner within the scoring window
    const evidence = await this.getPartnerEvidence(partnerId);

    // Calculate new score
    const newScore = await this.scoreCalculator.calculateScore(partnerId, evidence);

    // Create new trust score record
    const trustScoreRecord: TrustScoreRecord = {
      id: this.generateId(),
      partnerId,
      score: newScore.overallScore,
      components: newScore.components,
      calculatedAt: new Date(),
      validUntil: new Date(Date.now() + 24 * 60 * 60 * 1000),
      evidence: newScore.evidence,
    };

    // Store the new record
    await this.storeTrustScoreRecord(trustScoreRecord);

    return trustScoreRecord;
  }

  /**
   * Checks for significant trust score changes and triggers notifications
   * Implements Requirements 5.6
   */
  private async checkForSignificantChanges(
    oldScore: TrustScoreRecord | null,
    newScore: TrustScoreRecord
  ): Promise<void> {
    if (!oldScore) return;

    const scoreDifference = Math.abs(newScore.score - oldScore.score);
    const significantChangeThreshold = 10; // 10 point change is significant

    if (scoreDifference >= significantChangeThreshold) {
      this.logger.log(
        `Significant trust score change detected for partner ${newScore.partnerId}: ` +
        `${oldScore.score} -> ${newScore.score} (${scoreDifference > 0 ? '+' : ''}${scoreDifference})`
      );

      // TODO: Trigger notification to stakeholders
      await this.notifySignificantScoreChange(oldScore, newScore);
    }
  }

  /**
   * Gets all active partners for trust score recalculation
   */
  private async getAllActivePartnerIds(): Promise<string[]> {
    try {
      const partners = await this.partnerRepository.findActive();
      return partners.map(partner => partner.id);
    } catch (error) {
      this.logger.error('Failed to get active partner IDs:', error);
      throw error;
    }
  }

  /**
   * Gets all performance evidence for a partner within scoring window
   */
  private async getPartnerEvidence(partnerId: string): Promise<PerformanceEvidence[]> {
    try {
      // Get evidence from the last 90 days
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - 90);

      const trustScores = await this.trustScoreRepository.findHistoryByPartner(partnerId, 50);
      
      // Flatten all evidence from recent trust score records
      const allEvidence: PerformanceEvidence[] = [];
      for (const trustScore of trustScores) {
        if (trustScore.evidence) {
          allEvidence.push(...trustScore.evidence.filter(e => e.timestamp >= cutoffDate));
        }
      }

      return allEvidence;
    } catch (error) {
      this.logger.error(`Failed to get evidence for partner ${partnerId}:`, error);
      throw error;
    }
  }

  /**
   * Stores trust score record in database
   */
  private async storeTrustScoreRecord(record: TrustScoreRecord): Promise<void> {
    try {
      const evidenceData = record.evidence.map(evidence => ({
        type: evidence.type,
        value: evidence.value,
        weight: evidence.weight,
        timestamp: evidence.timestamp,
        description: evidence.description,
        source: evidence.source,
      }));

      await this.trustScoreRepository.createWithEvidence(
        {
          partnerId: record.partnerId,
          score: record.score,
          components: record.components,
          calculatedAt: record.calculatedAt,
          validUntil: record.validUntil,
        },
        evidenceData
      );

      this.logger.debug(`Stored trust score record for partner ${record.partnerId}`);
    } catch (error) {
      this.logger.error(`Failed to store trust score record:`, error);
      throw error;
    }
  }

  /**
   * Gets historical scores within date range
   */
  private async getHistoricalScores(
    partnerId: string,
    start: Date,
    end: Date
  ): Promise<TrustScoreRecord[]> {
    try {
      const allHistory = await this.trustScoreRepository.findHistoryByPartner(partnerId, 100);
      
      // Filter by date range
      return allHistory.filter(score => 
        score.calculatedAt >= start && score.calculatedAt <= end
      );
    } catch (error) {
      this.logger.error(`Failed to get historical scores for partner ${partnerId}:`, error);
      throw error;
    }
  }

  /**
   * Notifies stakeholders of significant trust score changes
   * Implements Requirements 5.6
   */
  private async notifySignificantScoreChange(
    oldScore: TrustScoreRecord,
    newScore: TrustScoreRecord
  ): Promise<void> {
    try {
      const scoreDifference = newScore.score - oldScore.score;
      const changeType = scoreDifference > 0 ? 'IMPROVEMENT' : 'DECLINE';
      
      // Create notification payload
      const notification = {
        type: 'TRUST_SCORE_CHANGE',
        partnerId: newScore.partnerId,
        data: {
          oldScore: oldScore.score,
          newScore: newScore.score,
          scoreDifference,
          changeType,
          timestamp: newScore.calculatedAt,
          components: {
            old: oldScore.components,
            new: newScore.components
          }
        }
      };

      // Log the significant change
      this.logger.log(
        `Significant trust score ${changeType} for partner ${newScore.partnerId}: ` +
        `${oldScore.score} -> ${newScore.score} (${scoreDifference > 0 ? '+' : ''}${scoreDifference})`
      );

      // TODO: Send notification to notification service
      // await this.notificationService.sendNotification(notification);

      // Store notification for API retrieval
      await this.storeScoreChangeNotification(notification);

    } catch (error) {
      this.logger.error('Failed to notify significant score change:', error);
      // Don't throw - notification failure shouldn't break score calculation
    }
  }

  /**
   * Stores score change notification for later retrieval
   */
  private async storeScoreChangeNotification(notification: any): Promise<void> {
    try {
      // TODO: Implement notification storage
      // This would typically store in a notifications table or cache
      this.logger.debug(`Stored score change notification for partner ${notification.partnerId}`);
    } catch (error) {
      this.logger.error('Failed to store score change notification:', error);
    }
  }

  /**
   * Gets trust score methodology information
   * Implements Requirements 5.5
   */
  async getTrustScoreMethodology(): Promise<{
    componentWeights: Record<string, { weight: number; description: string }>;
    evidenceTypes: Array<{ type: string; description: string; weight: number }>;
    calculationMethod: string;
    recencyFactor: string;
  }> {
    return {
      componentWeights: {
        deliveryPerformance: {
          weight: 0.4,
          description: 'On-time delivery rate and SLA compliance performance'
        },
        reliability: {
          weight: 0.3,
          description: 'Consolidation acceptance rate and delivery completion rate'
        },
        quality: {
          weight: 0.2,
          description: 'Customer feedback scores and package damage rates'
        },
        responsiveness: {
          weight: 0.1,
          description: 'Response time to requests and communication quality'
        }
      },
      evidenceTypes: [
        { type: 'ON_TIME_DELIVERY', description: 'Percentage of deliveries completed on time', weight: 0.4 },
        { type: 'SLA_COMPLIANCE', description: 'Percentage of deliveries meeting SLA requirements', weight: 0.3 },
        { type: 'ACCEPTANCE_RATE', description: 'Percentage of consolidation requests accepted', weight: 0.2 },
        { type: 'COMPLETION_RATE', description: 'Percentage of accepted deliveries completed', weight: 0.3 },
        { type: 'CUSTOMER_FEEDBACK', description: 'Average customer satisfaction rating', weight: 0.2 },
        { type: 'DAMAGE_RATE', description: 'Percentage of packages damaged during delivery', weight: 0.25 },
        { type: 'RESPONSE_TIME', description: 'Average response time to consolidation requests', weight: 0.1 },
        { type: 'COMMUNICATION_QUALITY', description: 'Quality of communication with dispatchers', weight: 0.1 }
      ],
      calculationMethod: 'Weighted average of component scores with recency-based evidence weighting',
      recencyFactor: 'Recent performance evidence is weighted more heavily using exponential decay (decay rate: 0.1)'
    };
  }

  private generateId(): string {
    return `trust_score_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}