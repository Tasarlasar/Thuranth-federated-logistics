import { __awaiter } from "tslib";
import { Vehicle } from '../entities/Vehicle';
import { BaseRepository } from './BaseRepository';
export class VehicleRepository extends BaseRepository {
    constructor(dataSource) {
        super(Vehicle, dataSource);
    }
    /**
     * Find vehicles by status
     */
    findByStatus(status) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                return yield this.repository.find({
                    where: { status },
                    relations: ['driver', 'partner'],
                });
            }
            catch (error) {
                throw new Error(`Failed to find vehicles by status: ${error.message}`);
            }
        });
    }
    /**
     * Find active vehicles with available capacity
     */
    findActiveWithCapacity(minWeight, minVolume) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                return yield this.repository
                    .createQueryBuilder('vehicle')
                    .leftJoinAndSelect('vehicle.driver', 'driver')
                    .leftJoinAndSelect('vehicle.partner', 'partner')
                    .where('vehicle.status = :status', { status: 'ACTIVE' })
                    .andWhere('(vehicle.maxWeight - vehicle.currentWeight) >= :minWeight', { minWeight })
                    .andWhere('(vehicle.maxVolume - vehicle.currentVolume) >= :minVolume', { minVolume })
                    .getMany();
            }
            catch (error) {
                throw new Error(`Failed to find active vehicles with capacity: ${error.message}`);
            }
        });
    }
    /**
     * Find vehicles by type
     */
    findByType(type) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                return yield this.repository.find({
                    where: { type },
                    relations: ['driver', 'partner'],
                });
            }
            catch (error) {
                throw new Error(`Failed to find vehicles by type: ${error.message}`);
            }
        });
    }
    /**
     * Find vehicles by partner
     */
    findByPartner(partnerId) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                return yield this.repository.find({
                    where: { partnerId },
                    relations: ['driver', 'partner'],
                });
            }
            catch (error) {
                throw new Error(`Failed to find vehicles by partner: ${error.message}`);
            }
        });
    }
    /**
     * Find vehicles by driver
     */
    findByDriver(driverId) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                return yield this.repository.find({
                    where: { driverId },
                    relations: ['driver', 'partner'],
                });
            }
            catch (error) {
                throw new Error(`Failed to find vehicles by driver: ${error.message}`);
            }
        });
    }
    /**
     * Update vehicle location
     */
    updateLocation(vehicleId, location) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                yield this.repository.update(vehicleId, {
                    currentLocation: location,
                    lastLocationUpdate: new Date(),
                });
                return yield this.findById(vehicleId);
            }
            catch (error) {
                throw new Error(`Failed to update vehicle location: ${error.message}`);
            }
        });
    }
    /**
     * Update vehicle capacity
     */
    updateCapacity(vehicleId, currentWeight, currentVolume) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const vehicle = yield this.findById(vehicleId);
                if (!vehicle) {
                    throw new Error('Vehicle not found');
                }
                if (currentWeight > vehicle.maxWeight) {
                    throw new Error('Current weight exceeds maximum capacity');
                }
                if (currentVolume > vehicle.maxVolume) {
                    throw new Error('Current volume exceeds maximum capacity');
                }
                yield this.repository.update(vehicleId, {
                    currentWeight,
                    currentVolume,
                });
                return yield this.findById(vehicleId);
            }
            catch (error) {
                throw new Error(`Failed to update vehicle capacity: ${error.message}`);
            }
        });
    }
    /**
     * Assign parcel to vehicle
     */
    assignParcel(vehicleId, parcelId) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const vehicle = yield this.findById(vehicleId);
                if (!vehicle) {
                    throw new Error('Vehicle not found');
                }
                const updatedParcels = [...vehicle.assignedParcels, parcelId];
                yield this.repository.update(vehicleId, {
                    assignedParcels: updatedParcels,
                });
                return yield this.findById(vehicleId);
            }
            catch (error) {
                throw new Error(`Failed to assign parcel to vehicle: ${error.message}`);
            }
        });
    }
    /**
     * Remove parcel from vehicle
     */
    removeParcel(vehicleId, parcelId) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const vehicle = yield this.findById(vehicleId);
                if (!vehicle) {
                    throw new Error('Vehicle not found');
                }
                const updatedParcels = vehicle.assignedParcels.filter(id => id !== parcelId);
                yield this.repository.update(vehicleId, {
                    assignedParcels: updatedParcels,
                });
                return yield this.findById(vehicleId);
            }
            catch (error) {
                throw new Error(`Failed to remove parcel from vehicle: ${error.message}`);
            }
        });
    }
    /**
     * Search vehicles with filters
     */
    searchWithFilters(filters) {
        return __awaiter(this, void 0, void 0, function* () {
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
                return yield queryBuilder.getMany();
            }
            catch (error) {
                throw new Error(`Failed to search vehicles with filters: ${error.message}`);
            }
        });
    }
    /**
     * Find vehicles near location (within radius in km)
     */
    findNearLocation(latitude, longitude, radiusKm) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                // Using PostGIS-style distance calculation
                // Note: This requires PostGIS extension for production use
                return yield this.repository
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
            }
            catch (error) {
                throw new Error(`Failed to find vehicles near location: ${error.message}`);
            }
        });
    }
}
//# sourceMappingURL=VehicleRepository.js.map