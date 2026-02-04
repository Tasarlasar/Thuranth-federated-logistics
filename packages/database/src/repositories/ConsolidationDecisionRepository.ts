import { DataSource } from 'typeorm';
import { ConsolidationDecision } from '../entities/ConsolidationDecision';
import { BaseRepository } from './BaseRepository';
import { DecisionType, DecisionSearchFilters } from '@thuranth/shared-types';

export class ConsolidationDecisionRepository extends BaseRepository<ConsolidationDecision> {
  constructor(dataSource: DataSource) {
    super(ConsolidationDecision, dataSource);
  }

  /**
   * Find decisions by status
   */
  async findByDecision(decision: DecisionType): Promise<ConsolidationDecision[]> {
    try {
      return await this.repository.find({
        where: { decision },
        relations: ['parcel', 'vehicle', 'requestedByUser', 'approvedByUser'],
        order: { createdAt: 'DESC' },
      });
    } catch (error) {
      throw new Error(`Failed to find decisions by status: ${error.message}`);
    }
  }

  /**
   * Find pending decisions
   */
  async findPendingDecisions(): Promise<ConsolidationDecision[]> {
    try {
      return await this.repository.find({
        where: { decision: 'PENDING' },
        relations: ['parcel', 'vehicle', 'requestedByUser'],
        order: { createdAt: 'ASC' },
      });
    } catch (error) {
      throw new Error(`Failed to find pending decisions: ${error.message}`);
    }
  }

  /**
   * Find decisions by parcel
   */
  async findByParcel(parcelId: string): Promise<ConsolidationDecision[]> {
    try {
      return await this.repository.find({
        where: { parcelId },
        relations: ['parcel', 'vehicle', 'requestedByUser', 'approvedByUser'],
        order: { createdAt: 'DESC' },
      });
    } catch (error) {
      throw new Error(`Failed to find decisions by parcel: ${error.message}`);
    }
  }

  /**
   * Find decisions by vehicle
   */
  async findByVehicle(vehicleId: string): Promise<ConsolidationDecision[]> {
    try {
      return await this.repository.find({
        where: { vehicleId },
        relations: ['parcel', 'vehicle', 'requestedByUser', 'approvedByUser'],
        order: { createdAt: 'DESC' },
      });
    } catch (error) {
      throw new Error(`Failed to find decisions by vehicle: ${error.message}`);
    }
  }

  /**
   * Find decisions by user (requested by)
   */
  async findByRequestedBy(userId: string): Promise<ConsolidationDecision[]> {
    try {
      return await this.repository.find({
        where: { requestedBy: userId },
        relations: ['parcel', 'vehicle', 'requestedByUser', 'approvedByUser'],
        order: { createdAt: 'DESC' },
      });
    } catch (error) {
      throw new Error(`Failed to find decisions by requested user: ${error.message}`);
    }
  }

  /**
   * Find decisions by approver
   */
  async findByApprovedBy(userId: string): Promise<ConsolidationDecision[]> {
    try {
      return await this.repository.find({
        where: { approvedBy: userId },
        relations: ['parcel', 'vehicle', 'requestedByUser', 'approvedByUser'],
        order: { createdAt: 'DESC' },
      });
    } catch (error) {
      throw new Error(`Failed to find decisions by approver: ${error.message}`);
    }
  }

  /**
   * Approve decision
   */
  async approveDecision(decisionId: string, approvedBy: string, overrideReason?: string): Promise<ConsolidationDecision | null> {
    try {
      await this.repository.update(decisionId, {
        decision: 'APPROVE',
        approvedBy,
        approvedAt: new Date(),
        overrideReason: overrideReason || null,
      });
      return await this.findById(decisionId);
    } catch (error) {
      throw new Error(`Failed to approve decision: ${error.message}`);
    }
  }

  /**
   * Reject decision
   */
  async rejectDecision(decisionId: string, approvedBy: string, reason: string): Promise<ConsolidationDecision | null> {
    try {
      await this.repository.update(decisionId, {
        decision: 'REJECT',
        approvedBy,
        approvedAt: new Date(),
        overrideReason: reason,
      });
      return await this.findById(decisionId);
    } catch (error) {
      throw new Error(`Failed to reject decision: ${error.message}`);
    }
  }

  /**
   * Execute decision
   */
  async executeDecision(decisionId: string): Promise<ConsolidationDecision | null> {
    try {
      const decision = await this.findById(decisionId);
      if (!decision) {
        throw new Error('Decision not found');
      }

      if (decision.decision !== 'APPROVE') {
        throw new Error('Only approved decisions can be executed');
      }

      await this.repository.update(decisionId, {
        executedAt: new Date(),
      });

      return await this.findById(decisionId);
    } catch (error) {
      throw new Error(`Failed to execute decision: ${error.message}`);
    }
  }

  /**
   * Find shadow mode decisions
   */
  async findShadowModeDecisions(): Promise<ConsolidationDecision[]> {
    try {
      return await this.repository.find({
        where: { shadowMode: true },
        relations: ['parcel', 'vehicle', 'requestedByUser', 'approvedByUser'],
        order: { createdAt: 'DESC' },
      });
    } catch (error) {
      throw new Error(`Failed to find shadow mode decisions: ${error.message}`);
    }
  }

  /**
   * Search decisions with filters
   */
  async searchWithFilters(filters: DecisionSearchFilters): Promise<ConsolidationDecision[]> {
    try {
      const queryBuilder = this.repository
        .createQueryBuilder('decision')
        .leftJoinAndSelect('decision.parcel', 'parcel')
        .leftJoinAndSelect('decision.vehicle', 'vehicle')
        .leftJoinAndSelect('decision.requestedByUser', 'requestedByUser')
        .leftJoinAndSelect('decision.approvedByUser', 'approvedByUser');

      if (filters.decision && filters.decision.length > 0) {
        queryBuilder.andWhere('decision.decision IN (:...decisions)', { decisions: filters.decision });
      }

      if (filters.dateRange) {
        queryBuilder
          .andWhere('decision.createdAt >= :startDate', { startDate: filters.dateRange.start })
          .andWhere('decision.createdAt <= :endDate', { endDate: filters.dateRange.end });
      }

      if (filters.parcelId) {
        queryBuilder.andWhere('decision.parcelId = :parcelId', { parcelId: filters.parcelId });
      }

      if (filters.vehicleId) {
        queryBuilder.andWhere('decision.vehicleId = :vehicleId', { vehicleId: filters.vehicleId });
      }

      if (filters.requestedBy) {
        queryBuilder.andWhere('decision.requestedBy = :requestedBy', { requestedBy: filters.requestedBy });
      }

      if (filters.approvedBy) {
        queryBuilder.andWhere('decision.approvedBy = :approvedBy', { approvedBy: filters.approvedBy });
      }

      if (filters.shadowMode !== undefined) {
        queryBuilder.andWhere('decision.shadowMode = :shadowMode', { shadowMode: filters.shadowMode });
      }

      return await queryBuilder
        .orderBy('decision.createdAt', 'DESC')
        .getMany();
    } catch (error) {
      throw new Error(`Failed to search decisions with filters: ${error.message}`);
    }
  }

  /**
   * Get decision statistics
   */
  async getStatistics(): Promise<{
    total: number;
    byDecision: Record<DecisionType, number>;
    averageConfidenceScore: number;
    shadowModeCount: number;
  }> {
    try {
      const total = await this.repository.count();
      
      const decisionCounts = await this.repository
        .createQueryBuilder('decision')
        .select('decision.decision', 'decision')
        .addSelect('COUNT(*)', 'count')
        .groupBy('decision.decision')
        .getRawMany();

      const avgConfidence = await this.repository
        .createQueryBuilder('decision')
        .select('AVG(decision.confidenceScore)', 'average')
        .getRawOne();

      const shadowModeCount = await this.repository.count({ where: { shadowMode: true } });

      const byDecision = decisionCounts.reduce((acc, item) => {
        acc[item.decision as DecisionType] = parseInt(item.count);
        return acc;
      }, {} as Record<DecisionType, number>);

      return {
        total,
        byDecision,
        averageConfidenceScore: parseFloat(avgConfidence.average) || 0,
        shadowModeCount,
      };
    } catch (error) {
      throw new Error(`Failed to get decision statistics: ${error.message}`);
    }
  }
}