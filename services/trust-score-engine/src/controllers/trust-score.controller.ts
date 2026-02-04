import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  HttpStatus,
  HttpException,
} from '@nestjs/common';
import {
  TrustScoreUpdate,
  TrustScoreRecord,
  TrustScoreHistory,
  ApiResponse,
  TrustScoreComponents,
} from '@thuranth/shared-types';
import { TrustScoreEngineService } from '../services/trust-score-engine.service';

// New interfaces for transparency APIs
interface TrustScoreMethodology {
  componentWeights: {
    deliveryPerformance: { weight: number; description: string };
    reliability: { weight: number; description: string };
    quality: { weight: number; description: string };
    responsiveness: { weight: number; description: string };
  };
  evidenceTypes: Array<{
    type: string;
    description: string;
    weight: number;
    normalizationMethod: string;
  }>;
  recencyFactor: {
    description: string;
    decayRate: number;
    maxAge: number;
  };
  scoringWindow: {
    days: number;
    description: string;
  };
}

interface ScoreChangeNotification {
  partnerId: string;
  oldScore: number;
  newScore: number;
  scoreDifference: number;
  changeType: 'IMPROVEMENT' | 'DECLINE';
  timestamp: Date;
  significantChange: boolean;
  components: {
    old: TrustScoreComponents;
    new: TrustScoreComponents;
  };
}

@Controller('trust-scores')
export class TrustScoreController {
  constructor(private trustScoreEngine: TrustScoreEngineService) {}

  /**
   * Updates trust score based on new performance evidence
   * POST /trust-scores/update
   */
  @Post('update')
  async updateTrustScore(@Body() update: TrustScoreUpdate): Promise<ApiResponse<TrustScoreRecord>> {
    try {
      const result = await this.trustScoreEngine.updateTrustScore(update);
      
      return {
        success: true,
        data: result,
        timestamp: new Date(),
      };
    } catch (error) {
      throw new HttpException(
        {
          success: false,
          error: error.message,
          timestamp: new Date(),
        },
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * Batch updates multiple trust scores
   * POST /trust-scores/batch-update
   */
  @Post('batch-update')
  async batchUpdateTrustScores(
    @Body() updates: TrustScoreUpdate[]
  ): Promise<ApiResponse<TrustScoreRecord[]>> {
    try {
      const results = await this.trustScoreEngine.batchUpdateTrustScores(updates);
      
      return {
        success: true,
        data: results,
        timestamp: new Date(),
      };
    } catch (error) {
      throw new HttpException(
        {
          success: false,
          error: error.message,
          timestamp: new Date(),
        },
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * Gets current trust score for a partner
   * GET /trust-scores/:partnerId
   */
  @Get(':partnerId')
  async getCurrentTrustScore(@Param('partnerId') partnerId: string): Promise<ApiResponse<TrustScoreRecord>> {
    try {
      const result = await this.trustScoreEngine.getCurrentTrustScore(partnerId);
      
      if (!result) {
        throw new HttpException(
          {
            success: false,
            timestamp: new Date(),
          },
          HttpStatus.NOT_FOUND
        );
      }

      return {
        success: true,
        data: result,
        timestamp: new Date(),
      };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      
      throw new HttpException(
        {
          success: false,
          error: error.message,
          timestamp: new Date(),
        },
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * Gets trust score history for a partner
   * GET /trust-scores/:partnerId/history
   */
  @Get(':partnerId/history')
  async getTrustScoreHistory(
    @Param('partnerId') partnerId: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string
  ): Promise<ApiResponse<TrustScoreHistory>> {
    try {
      // Default to last 30 days if dates not provided
      const periodStart = startDate ? new Date(startDate) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      const periodEnd = endDate ? new Date(endDate) : new Date();

      // Validate date range
      if (periodStart >= periodEnd) {
        throw new HttpException(
          {
            success: false,
            timestamp: new Date(),
          },
          HttpStatus.BAD_REQUEST
        );
      }

      const result = await this.trustScoreEngine.getTrustScoreHistory(partnerId, periodStart, periodEnd);
      
      return {
        success: true,
        data: result,
        timestamp: new Date(),
      };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      
      throw new HttpException(
        {
          success: false,
          error: error.message,
          timestamp: new Date(),
        },
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * Gets trust score methodology and calculation details
   * GET /trust-scores/methodology
   * Implements Requirements 5.5 - Transparent scoring methodology
   */
  @Get('methodology')
  async getTrustScoreMethodology(): Promise<ApiResponse<TrustScoreMethodology>> {
    try {
      const methodology: TrustScoreMethodology = {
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
          {
            type: 'ON_TIME_DELIVERY',
            description: 'Percentage of deliveries completed on time',
            weight: 0.4,
            normalizationMethod: 'Direct percentage (0-100)'
          },
          {
            type: 'SLA_COMPLIANCE',
            description: 'Percentage of deliveries meeting SLA requirements',
            weight: 0.3,
            normalizationMethod: 'Direct percentage (0-100)'
          },
          {
            type: 'ACCEPTANCE_RATE',
            description: 'Percentage of consolidation requests accepted',
            weight: 0.2,
            normalizationMethod: 'Direct percentage (0-100)'
          },
          {
            type: 'COMPLETION_RATE',
            description: 'Percentage of accepted deliveries completed',
            weight: 0.3,
            normalizationMethod: 'Direct percentage (0-100)'
          },
          {
            type: 'CUSTOMER_FEEDBACK',
            description: 'Average customer satisfaction rating',
            weight: 0.2,
            normalizationMethod: 'Scale 1-5 converted to 0-100'
          },
          {
            type: 'DAMAGE_RATE',
            description: 'Percentage of packages damaged during delivery',
            weight: 0.25,
            normalizationMethod: 'Inverted percentage (lower damage = higher score)'
          },
          {
            type: 'RESPONSE_TIME',
            description: 'Average response time to consolidation requests (minutes)',
            weight: 0.1,
            normalizationMethod: 'Scaled where <5min=100, >60min=0'
          },
          {
            type: 'COMMUNICATION_QUALITY',
            description: 'Quality of communication with dispatchers and customers',
            weight: 0.1,
            normalizationMethod: 'Direct score (0-100)'
          }
        ],
        recencyFactor: {
          description: 'Recent performance is weighted more heavily than historical data',
          decayRate: 0.1,
          maxAge: 30
        },
        scoringWindow: {
          days: 90,
          description: 'Trust scores are calculated based on performance evidence from the last 90 days'
        }
      };

      return {
        success: true,
        data: methodology,
        timestamp: new Date(),
      };
    } catch (error) {
      throw new HttpException(
        {
          success: false,
          error: error.message,
          timestamp: new Date(),
        },
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * Gets detailed trust score breakdown for a partner
   * GET /trust-scores/:partnerId/breakdown
   * Implements Requirements 5.5, 5.7 - Detailed score transparency
   */
  @Get(':partnerId/breakdown')
  async getTrustScoreBreakdown(@Param('partnerId') partnerId: string): Promise<ApiResponse<{
    currentScore: TrustScoreRecord;
    componentBreakdown: {
      component: string;
      score: number;
      weight: number;
      contribution: number;
      evidenceCount: number;
      lastUpdated: Date;
    }[];
    recentEvidence: Array<{
      type: string;
      value: number;
      normalizedValue: number;
      weight: number;
      timestamp: Date;
      description: string;
      ageInDays: number;
    }>;
  }>> {
    try {
      const currentScore = await this.trustScoreEngine.getCurrentTrustScore(partnerId);
      
      if (!currentScore) {
        throw new HttpException(
          {
            success: false,
            timestamp: new Date(),
          },
          HttpStatus.NOT_FOUND
        );
      }

      // Calculate component breakdown
      const componentBreakdown = [
        {
          component: 'Delivery Performance',
          score: currentScore.components.deliveryPerformance,
          weight: 0.4,
          contribution: currentScore.components.deliveryPerformance * 0.4,
          evidenceCount: currentScore.evidence.filter(e => 
            e.type === 'ON_TIME_DELIVERY' || e.type === 'SLA_COMPLIANCE'
          ).length,
          lastUpdated: this.getLastEvidenceDate(currentScore.evidence, ['ON_TIME_DELIVERY', 'SLA_COMPLIANCE'])
        },
        {
          component: 'Reliability',
          score: currentScore.components.reliability,
          weight: 0.3,
          contribution: currentScore.components.reliability * 0.3,
          evidenceCount: currentScore.evidence.filter(e => 
            e.type === 'ACCEPTANCE_RATE' || e.type === 'COMPLETION_RATE'
          ).length,
          lastUpdated: this.getLastEvidenceDate(currentScore.evidence, ['ACCEPTANCE_RATE', 'COMPLETION_RATE'])
        },
        {
          component: 'Quality',
          score: currentScore.components.quality,
          weight: 0.2,
          contribution: currentScore.components.quality * 0.2,
          evidenceCount: currentScore.evidence.filter(e => 
            e.type === 'CUSTOMER_FEEDBACK' || e.type === 'DAMAGE_RATE'
          ).length,
          lastUpdated: this.getLastEvidenceDate(currentScore.evidence, ['CUSTOMER_FEEDBACK', 'DAMAGE_RATE'])
        },
        {
          component: 'Responsiveness',
          score: currentScore.components.responsiveness,
          weight: 0.1,
          contribution: currentScore.components.responsiveness * 0.1,
          evidenceCount: currentScore.evidence.filter(e => 
            e.type === 'RESPONSE_TIME' || e.type === 'COMMUNICATION_QUALITY'
          ).length,
          lastUpdated: this.getLastEvidenceDate(currentScore.evidence, ['RESPONSE_TIME', 'COMMUNICATION_QUALITY'])
        }
      ];

      // Format recent evidence with age calculation
      const now = new Date();
      const recentEvidence = currentScore.evidence.map(evidence => ({
        type: evidence.type,
        value: evidence.value,
        normalizedValue: evidence.value, // Already normalized in the evidence
        weight: evidence.weight,
        timestamp: evidence.timestamp,
        description: evidence.description,
        ageInDays: Math.floor((now.getTime() - evidence.timestamp.getTime()) / (1000 * 60 * 60 * 24))
      })).sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());

      return {
        success: true,
        data: {
          currentScore,
          componentBreakdown,
          recentEvidence
        },
        timestamp: new Date(),
      };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      
      throw new HttpException(
        {
          success: false,
          error: error.message,
          timestamp: new Date(),
        },
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * Gets trust score change notifications for a partner
   * GET /trust-scores/:partnerId/notifications
   * Implements Requirements 5.6 - Score change notifications
   */
  @Get(':partnerId/notifications')
  async getScoreChangeNotifications(
    @Param('partnerId') partnerId: string,
    @Query('days') days?: string
  ): Promise<ApiResponse<ScoreChangeNotification[]>> {
    try {
      const lookbackDays = days ? parseInt(days) : 30;
      const startDate = new Date(Date.now() - lookbackDays * 24 * 60 * 60 * 1000);
      const endDate = new Date();

      const history = await this.trustScoreEngine.getTrustScoreHistory(partnerId, startDate, endDate);
      
      // Generate change notifications from score history
      const notifications: ScoreChangeNotification[] = [];
      const scores = history.scores.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());

      for (let i = 1; i < scores.length; i++) {
        const oldScore = scores[i - 1];
        const newScore = scores[i];
        const scoreDifference = newScore.score - oldScore.score;
        const significantChange = Math.abs(scoreDifference) >= 10;

        if (significantChange) {
          notifications.push({
            partnerId,
            oldScore: oldScore.score,
            newScore: newScore.score,
            scoreDifference,
            changeType: scoreDifference > 0 ? 'IMPROVEMENT' : 'DECLINE',
            timestamp: newScore.timestamp,
            significantChange,
            components: {
              old: oldScore.components,
              new: newScore.components
            }
          });
        }
      }

      return {
        success: true,
        data: notifications,
        timestamp: new Date(),
      };
    } catch (error) {
      throw new HttpException(
        {
          success: false,
          error: error.message,
          timestamp: new Date(),
        },
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * Gets trust score statistics and benchmarks
   * GET /trust-scores/statistics
   * Implements Requirements 5.7 - Performance analysis
   */
  @Get('statistics')
  async getTrustScoreStatistics(): Promise<ApiResponse<{
    totalPartners: number;
    averageScore: number;
    scoreDistribution: { range: string; count: number; percentage: number }[];
    topPerformers: Array<{ partnerId: string; score: number; trend: string }>;
    recentTrends: {
      improving: number;
      declining: number;
      stable: number;
    };
  }>> {
    try {
      // This would typically come from a dedicated statistics service
      // For now, we'll return mock data structure
      const statistics = {
        totalPartners: 0,
        averageScore: 0,
        scoreDistribution: [],
        topPerformers: [],
        recentTrends: {
          improving: 0,
          declining: 0,
          stable: 0
        }
      };

      // TODO: Implement actual statistics calculation
      // This would involve:
      // 1. Querying all active partners
      // 2. Calculating distribution statistics
      // 3. Identifying top performers
      // 4. Analyzing recent trends

      return {
        success: true,
        data: statistics,
        timestamp: new Date(),
      };
    } catch (error) {
      throw new HttpException(
        {
          success: false,
          error: error.message,
          timestamp: new Date(),
        },
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * Helper method to get the last evidence date for specific types
   */
  private getLastEvidenceDate(evidence: any[], types: string[]): Date {
    const relevantEvidence = evidence.filter(e => types.includes(e.type));
    if (relevantEvidence.length === 0) {
      return new Date(0); // Return epoch if no evidence
    }
    
    return relevantEvidence.reduce((latest, current) => 
      current.timestamp > latest ? current.timestamp : latest, 
      relevantEvidence[0].timestamp
    );
  }

  /**
   * Health check endpoint
   * GET /trust-scores/health
   */
  @Get('health')
  async healthCheck(): Promise<ApiResponse<{ status: string; timestamp: string }>> {
    return {
      success: true,
      data: {
        status: 'healthy',
        timestamp: new Date().toISOString(),
      },
      timestamp: new Date(),
    };
  }
}