import { DataSource } from 'typeorm';
import { Parcel } from '../entities/Parcel';
import { BaseRepository } from './BaseRepository';
import { ParcelStatus, ParcelPriority, ParcelSearchFilters } from '@thuranth/shared-types';

export class ParcelRepository extends BaseRepository<Parcel> {
  constructor(dataSource: DataSource) {
    super(Parcel, dataSource);
  }

  /**
   * Find parcels by status
   */
  async findByStatus(status: ParcelStatus): Promise<Parcel[]> {
    try {
      return await this.repository.find({
        where: { status },
        relations: ['custodyHistory'],
        order: { createdAt: 'DESC' },
      });
    } catch (error) {
      throw new Error(`Failed to find parcels by status: ${error.message}`);
    }
  }

  /**
   * Find parcels by priority
   */
  async findByPriority(priority: ParcelPriority): Promise<Parcel[]> {
    try {
      return await this.repository.find({
        where: { priority },
        relations: ['custodyHistory'],
        order: { slaDeadline: 'ASC' },
      });
    } catch (error) {
      throw new Error(`Failed to find parcels by priority: ${error.message}`);
    }
  }

  /**
   * Find pending parcels (candidates for consolidation)
   */
  async findPendingParcels(): Promise<Parcel[]> {
    try {
      return await this.repository.find({
        where: { status: 'PENDING' },
        relations: ['custodyHistory'],
        order: { priority: 'DESC', slaDeadline: 'ASC' },
      });
    } catch (error) {
      throw new Error(`Failed to find pending parcels: ${error.message}`);
    }
  }

  /**
   * Find parcels with approaching SLA deadline
   */
  async findWithApproachingSLA(hoursThreshold: number): Promise<Parcel[]> {
    try {
      const thresholdDate = new Date();
      thresholdDate.setHours(thresholdDate.getHours() + hoursThreshold);

      return await this.repository
        .createQueryBuilder('parcel')
        .leftJoinAndSelect('parcel.custodyHistory', 'custodyHistory')
        .where('parcel.slaDeadline <= :threshold', { threshold: thresholdDate })
        .andWhere('parcel.status IN (:...statuses)', { statuses: ['PENDING', 'ASSIGNED', 'IN_TRANSIT'] })
        .orderBy('parcel.slaDeadline', 'ASC')
        .getMany();
    } catch (error) {
      throw new Error(`Failed to find parcels with approaching SLA: ${error.message}`);
    }
  }

  /**
   * Find parcel by tracking number
   */
  async findByTrackingNumber(trackingNumber: string): Promise<Parcel | null> {
    try {
      return await this.repository.findOne({
        where: { trackingNumber },
        relations: ['custodyHistory', 'consolidationDecisions'],
      });
    } catch (error) {
      throw new Error(`Failed to find parcel by tracking number: ${error.message}`);
    }
  }

  /**
   * Update parcel status
   */
  async updateStatus(parcelId: string, status: ParcelStatus): Promise<Parcel | null> {
    try {
      await this.repository.update(parcelId, { 
        status,
        updatedAt: new Date(),
      });
      return await this.findById(parcelId);
    } catch (error) {
      throw new Error(`Failed to update parcel status: ${error.message}`);
    }
  }

  /**
   * Search parcels with filters
   */
  async searchWithFilters(filters: ParcelSearchFilters): Promise<Parcel[]> {
    try {
      const queryBuilder = this.repository
        .createQueryBuilder('parcel')
        .leftJoinAndSelect('parcel.custodyHistory', 'custodyHistory');

      if (filters.status && filters.status.length > 0) {
        queryBuilder.andWhere('parcel.status IN (:...statuses)', { statuses: filters.status });
      }

      if (filters.priority && filters.priority.length > 0) {
        queryBuilder.andWhere('parcel.priority IN (:...priorities)', { priorities: filters.priority });
      }

      if (filters.dateRange) {
        queryBuilder
          .andWhere('parcel.createdAt >= :startDate', { startDate: filters.dateRange.start })
          .andWhere('parcel.createdAt <= :endDate', { endDate: filters.dateRange.end });
      }

      if (filters.partnerId) {
        // This would require joining with vehicles/drivers to filter by partner
        queryBuilder
          .leftJoin('consolidation_decisions', 'cd', 'cd.parcelId = parcel.id')
          .leftJoin('vehicles', 'v', 'v.id = cd.vehicleId')
          .andWhere('v.partnerId = :partnerId', { partnerId: filters.partnerId });
      }

      return await queryBuilder
        .orderBy('parcel.createdAt', 'DESC')
        .getMany();
    } catch (error) {
      throw new Error(`Failed to search parcels with filters: ${error.message}`);
    }
  }

  /**
   * Find parcels by weight range
   */
  async findByWeightRange(minWeight: number, maxWeight: number): Promise<Parcel[]> {
    try {
      return await this.repository
        .createQueryBuilder('parcel')
        .where('parcel.weight >= :minWeight', { minWeight })
        .andWhere('parcel.weight <= :maxWeight', { maxWeight })
        .getMany();
    } catch (error) {
      throw new Error(`Failed to find parcels by weight range: ${error.message}`);
    }
  }

  /**
   * Find parcels by sender
   */
  async findBySender(senderId: string): Promise<Parcel[]> {
    try {
      return await this.repository.find({
        where: { senderId },
        relations: ['custodyHistory'],
        order: { createdAt: 'DESC' },
      });
    } catch (error) {
      throw new Error(`Failed to find parcels by sender: ${error.message}`);
    }
  }

  /**
   * Find parcels by recipient
   */
  async findByRecipient(recipientId: string): Promise<Parcel[]> {
    try {
      return await this.repository.find({
        where: { recipientId },
        relations: ['custodyHistory'],
        order: { createdAt: 'DESC' },
      });
    } catch (error) {
      throw new Error(`Failed to find parcels by recipient: ${error.message}`);
    }
  }

  /**
   * Get parcel statistics
   */
  async getStatistics(): Promise<{
    total: number;
    byStatus: Record<ParcelStatus, number>;
    byPriority: Record<ParcelPriority, number>;
  }> {
    try {
      const total = await this.repository.count();
      
      const statusCounts = await this.repository
        .createQueryBuilder('parcel')
        .select('parcel.status', 'status')
        .addSelect('COUNT(*)', 'count')
        .groupBy('parcel.status')
        .getRawMany();

      const priorityCounts = await this.repository
        .createQueryBuilder('parcel')
        .select('parcel.priority', 'priority')
        .addSelect('COUNT(*)', 'count')
        .groupBy('parcel.priority')
        .getRawMany();

      const byStatus = statusCounts.reduce((acc, item) => {
        acc[item.status as ParcelStatus] = parseInt(item.count);
        return acc;
      }, {} as Record<ParcelStatus, number>);

      const byPriority = priorityCounts.reduce((acc, item) => {
        acc[item.priority as ParcelPriority] = parseInt(item.count);
        return acc;
      }, {} as Record<ParcelPriority, number>);

      return { total, byStatus, byPriority };
    } catch (error) {
      throw new Error(`Failed to get parcel statistics: ${error.message}`);
    }
  }
}