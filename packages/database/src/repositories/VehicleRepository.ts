import { DataSource } from 'typeorm';
import { Vehicle } from '../entities/Vehicle';
import { BaseRepository } from './BaseRepository';
import { VehicleType, VehicleStatus, VehicleSearchFilters } from '@thuranth/shared-types';

export class VehicleRepository extends BaseRepository<Vehicle> {
  constructor(dataSource: DataSource) {
    super(Vehicle, dataSource);
  }

  /**
   * Find vehicles by status
   */
  async findByStatus(status: VehicleStatus): Promise<Vehicle[]> {
    try {
      return await this.repository.find({
        where: { status },
        relations: ['driver', 'partner'],
      });
    } catch (error) {
      throw new Error(`Failed to find vehicles by status: ${error.message}`);
    }
  }

  /**
   * Find active vehicles with available capacity
   */
  async findActiveWithCapacity(minWeight: number, minVolume: number): Promise<Vehicle[]> {
    try {
      return await this.repository
        .createQueryBuilder('vehicle')
        .leftJoinAndSelect('vehicle.driver', 'driver')
        .leftJoinAndSelect('vehicle.partner', 'partner')
        .where('vehicle.status = :status', { status: 'ACTIVE' })
        .andWhere('(vehicle.maxWeight - vehicle.currentWeight) >= :minWeight', { minWeight })
        .andWhere('(vehicle.maxVolume - vehicle.currentVolume) >= :minVolume', { minVolume })
        .getMany();
    } catch (error) {
      throw new Error(`Failed to find active vehicles with capacity: ${error.message}`);
    }
  }

  /**
   * Find vehicles by type
   */
  async findByType(type: VehicleType): Promise<Vehicle[]> {
    try {
      return await this.repository.find({
        where: { type },
        relations: ['driver', 'partner'],
      });
    } catch (error) {
      throw new Error(`Failed to find vehicles by type: ${error.message}`);
    }
  }

  /**
   * Find vehicles by partner
   */
  async findByPartner(partnerId: string): Promise<Vehicle[]> {
    try {
      return await this.repository.find({
        where: { partnerId },
        relations: ['driver', 'partner'],
      });
    } catch (error) {
      throw new Error(`Failed to find vehicles by partner: ${error.message}`);
    }
  }

  /**
   * Find vehicles by driver
   */
  async findByDriver(driverId: string): Promise<Vehicle[]> {
    try {
      return await this.repository.find({
        where: { driverId },
        relations: ['driver', 'partner'],
      });
    } catch (error) {
      throw new Error(`Failed to find vehicles by driver: ${error.message}`);
    }
  }

  /**
   * Update vehicle location
   */
  async updateLocation(vehicleId: string, location: any): Promise<Vehicle | null> {
    try {
      await this.repository.update(vehicleId, {
        currentLocation: location,
        lastLocationUpdate: new Date(),
      });
      return await this.findById(vehicleId);
    } catch (error) {
      throw new Error(`Failed to update vehicle location: ${error.message}`);
    }
  }

  /**
   * Update vehicle capacity
   */
  async updateCapacity(vehicleId: string, currentWeight: number, currentVolume: number): Promise<Vehicle | null> {
    try {
      const vehicle = await this.findById(vehicleId);
      if (!vehicle) {
        throw new Error('Vehicle not found');
      }

      if (currentWeight > vehicle.maxWeight) {
        throw new Error('Current weight exceeds maximum capacity');
      }

      if (currentVolume > vehicle.maxVolume) {
        throw new Error('Current volume exceeds maximum capacity');
      }

      await this.repository.update(vehicleId, {
        currentWeight,
        currentVolume,
      });

      return await this.findById(vehicleId);
    } catch (error) {
      throw new Error(`Failed to update vehicle capacity: ${error.message}`);
    }
  }

  /**
   * Assign parcel to vehicle
   */
  async assignParcel(vehicleId: string, parcelId: string): Promise<Vehicle | null> {
    try {
      const vehicle = await this.findById(vehicleId);
      if (!vehicle) {
        throw new Error('Vehicle not found');
      }

      const updatedParcels = [...vehicle.assignedParcels, parcelId];
      
      await this.repository.update(vehicleId, {
        assignedParcels: updatedParcels,
      });

      return await this.findById(vehicleId);
    } catch (error) {
      throw new Error(`Failed to assign parcel to vehicle: ${error.message}`);
    }
  }

  /**
   * Remove parcel from vehicle
   */
  async removeParcel(vehicleId: string, parcelId: string): Promise<Vehicle | null> {
    try {
      const vehicle = await this.findById(vehicleId);
      if (!vehicle) {
        throw new Error('Vehicle not found');
      }

      const updatedParcels = vehicle.assignedParcels.filter(id => id !== parcelId);
      
      await this.repository.update(vehicleId, {
        assignedParcels: updatedParcels,
      });

      return await this.findById(vehicleId);
    } catch (error) {
      throw new Error(`Failed to remove parcel from vehicle: ${error.message}`);
    }
  }

  /**
   * Search vehicles with filters
   */
  async searchWithFilters(filters: VehicleSearchFilters): Promise<Vehicle[]> {
    try {
      const queryBuilder = this.repository
        .createQueryBuilder('vehicle')
        .leftJoinAndSelect('vehicle.driver', 'driver')
        .leftJoinAndSelect('vehicle.partner', 'partner');

      if (filters.type && filters.type.length > 0) {
        queryBuilder.andWhere('vehicle.type IN (:...types)', { types: filters.type });
      }

      if (filters.status && filters.status.length > 0) {
        queryBuilder.andWhere('vehicle.status IN (:...statuses)', { statuses: filters.status });
      }

      if (filters.partnerId) {
        queryBuilder.andWhere('vehicle.partnerId = :partnerId', { partnerId: filters.partnerId });
      }

      if (filters.minTrustScore !== undefined) {
        queryBuilder.andWhere('vehicle.trustScore >= :minTrustScore', { minTrustScore: filters.minTrustScore });
      }

      if (filters.availableCapacity) {
        const { minWeight, minVolume } = filters.availableCapacity;
        queryBuilder
          .andWhere('(vehicle.maxWeight - vehicle.currentWeight) >= :minWeight', { minWeight })
          .andWhere('(vehicle.maxVolume - vehicle.currentVolume) >= :minVolume', { minVolume });
      }

      return await queryBuilder.getMany();
    } catch (error) {
      throw new Error(`Failed to search vehicles with filters: ${error.message}`);
    }
  }

  /**
   * Find vehicles near location (within radius in km)
   */
  async findNearLocation(latitude: number, longitude: number, radiusKm: number): Promise<Vehicle[]> {
    try {
      // Using PostGIS-style distance calculation
      // Note: This requires PostGIS extension for production use
      return await this.repository
        .createQueryBuilder('vehicle')
        .leftJoinAndSelect('vehicle.driver', 'driver')
        .leftJoinAndSelect('vehicle.partner', 'partner')
        .where('vehicle.status = :status', { status: 'ACTIVE' })
        .andWhere(`
          (6371 * acos(
            cos(radians(:latitude)) * 
            cos(radians((vehicle.currentLocation->>'latitude')::float)) * 
            cos(radians((vehicle.currentLocation->>'longitude')::float) - radians(:longitude)) + 
            sin(radians(:latitude)) * 
            sin(radians((vehicle.currentLocation->>'latitude')::float))
          )) <= :radius
        `, { latitude, longitude, radius: radiusKm })
        .getMany();
    } catch (error) {
      throw new Error(`Failed to find vehicles near location: ${error.message}`);
    }
  }
}