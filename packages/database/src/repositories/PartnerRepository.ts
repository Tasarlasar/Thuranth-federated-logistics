import { DataSource } from 'typeorm';
import { Partner } from '../entities/Partner';
import { BaseRepository } from './BaseRepository';
import { PartnerType } from '@thuranth/shared-types';

export class PartnerRepository extends BaseRepository<Partner> {
  constructor(dataSource: DataSource) {
    super(Partner, dataSource);
  }

  /**
   * Find partners by type
   */
  async findByType(type: PartnerType): Promise<Partner[]> {
    try {
      return await this.repository.find({
        where: { type },
        relations: ['users', 'vehicles'],
      });
    } catch (error) {
      throw new Error(`Failed to find partners by type: ${error.message}`);
    }
  }

  /**
   * Find active partners
   */
  async findActive(): Promise<Partner[]> {
    try {
      return await this.repository.find({
        where: { isActive: true },
        relations: ['users', 'vehicles'],
      });
    } catch (error) {
      throw new Error(`Failed to find active partners: ${error.message}`);
    }
  }

  /**
   * Find partners by trust score range
   */
  async findByTrustScoreRange(minScore: number, maxScore: number): Promise<Partner[]> {
    try {
      return await this.repository
        .createQueryBuilder('partner')
        .where('partner.trustScore >= :minScore', { minScore })
        .andWhere('partner.trustScore <= :maxScore', { maxScore })
        .leftJoinAndSelect('partner.users', 'users')
        .leftJoinAndSelect('partner.vehicles', 'vehicles')
        .getMany();
    } catch (error) {
      throw new Error(`Failed to find partners by trust score range: ${error.message}`);
    }
  }

  /**
   * Update partner trust score
   */
  async updateTrustScore(partnerId: string, newScore: number): Promise<Partner | null> {
    try {
      await this.repository.update(partnerId, { 
        trustScore: newScore,
        updatedAt: new Date(),
      });
      return await this.findById(partnerId);
    } catch (error) {
      throw new Error(`Failed to update partner trust score: ${error.message}`);
    }
  }

  /**
   * Find partner with full relations
   */
  async findByIdWithRelations(id: string): Promise<Partner | null> {
    try {
      return await this.repository.findOne({
        where: { id },
        relations: [
          'users',
          'vehicles',
          'vehicles.driver',
          'trustScoreRecords',
          'trustScoreRecords.evidence',
        ],
      });
    } catch (error) {
      throw new Error(`Failed to find partner with relations: ${error.message}`);
    }
  }

  /**
   * Search partners by name
   */
  async searchByName(searchTerm: string): Promise<Partner[]> {
    try {
      return await this.repository
        .createQueryBuilder('partner')
        .where('partner.name ILIKE :searchTerm', { searchTerm: `%${searchTerm}%` })
        .andWhere('partner.isActive = :isActive', { isActive: true })
        .getMany();
    } catch (error) {
      throw new Error(`Failed to search partners by name: ${error.message}`);
    }
  }
}