import { __awaiter } from "tslib";
import { Parcel } from '../entities/Parcel';
import { BaseRepository } from './BaseRepository';
export class ParcelRepository extends BaseRepository {
    constructor(dataSource) {
        super(Parcel, dataSource);
    }
    /**
     * Find parcels by status
     */
    findByStatus(status) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                return yield this.repository.find({
                    where: { status },
                    relations: ['custodyHistory'],
                    order: { createdAt: 'DESC' },
                });
            }
            catch (error) {
                throw new Error(`Failed to find parcels by status: ${error.message}`);
            }
        });
    }
    /**
     * Find parcels by priority
     */
    findByPriority(priority) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                return yield this.repository.find({
                    where: { priority },
                    relations: ['custodyHistory'],
                    order: { slaDeadline: 'ASC' },
                });
            }
            catch (error) {
                throw new Error(`Failed to find parcels by priority: ${error.message}`);
            }
        });
    }
    /**
     * Find pending parcels (candidates for consolidation)
     */
    findPendingParcels() {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                return yield this.repository.find({
                    where: { status: 'PENDING' },
                    relations: ['custodyHistory'],
                    order: { priority: 'DESC', slaDeadline: 'ASC' },
                });
            }
            catch (error) {
                throw new Error(`Failed to find pending parcels: ${error.message}`);
            }
        });
    }
    /**
     * Find parcels with approaching SLA deadline
     */
    findWithApproachingSLA(hoursThreshold) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const thresholdDate = new Date();
                thresholdDate.setHours(thresholdDate.getHours() + hoursThreshold);
                return yield this.repository
                    .createQueryBuilder('parcel')
                    .leftJoinAndSelect('parcel.custodyHistory', 'custodyHistory')
                    .where('parcel.slaDeadline <= :threshold', { threshold: thresholdDate })
                    .andWhere('parcel.status IN (:...statuses)', { statuses: ['PENDING', 'ASSIGNED', 'IN_TRANSIT'] })
                    .orderBy('parcel.slaDeadline', 'ASC')
                    .getMany();
            }
            catch (error) {
                throw new Error(`Failed to find parcels with approaching SLA: ${error.message}`);
            }
        });
    }
    /**
     * Find parcel by tracking number
     */
    findByTrackingNumber(trackingNumber) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                return yield this.repository.findOne({
                    where: { trackingNumber },
                    relations: ['custodyHistory', 'consolidationDecisions'],
                });
            }
            catch (error) {
                throw new Error(`Failed to find parcel by tracking number: ${error.message}`);
            }
        });
    }
    /**
     * Update parcel status
     */
    updateStatus(parcelId, status) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                yield this.repository.update(parcelId, {
                    status,
                    updatedAt: new Date(),
                });
                return yield this.findById(parcelId);
            }
            catch (error) {
                throw new Error(`Failed to update parcel status: ${error.message}`);
            }
        });
    }
    /**
     * Search parcels with filters
     */
    searchWithFilters(filters) {
        return __awaiter(this, void 0, void 0, function* () {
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
                return yield queryBuilder
                    .orderBy('parcel.createdAt', 'DESC')
                    .getMany();
            }
            catch (error) {
                throw new Error(`Failed to search parcels with filters: ${error.message}`);
            }
        });
    }
    /**
     * Find parcels by weight range
     */
    findByWeightRange(minWeight, maxWeight) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                return yield this.repository
                    .createQueryBuilder('parcel')
                    .where('parcel.weight >= :minWeight', { minWeight })
                    .andWhere('parcel.weight <= :maxWeight', { maxWeight })
                    .getMany();
            }
            catch (error) {
                throw new Error(`Failed to find parcels by weight range: ${error.message}`);
            }
        });
    }
    /**
     * Find parcels by sender
     */
    findBySender(senderId) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                return yield this.repository.find({
                    where: { senderId },
                    relations: ['custodyHistory'],
                    order: { createdAt: 'DESC' },
                });
            }
            catch (error) {
                throw new Error(`Failed to find parcels by sender: ${error.message}`);
            }
        });
    }
    /**
     * Find parcels by recipient
     */
    findByRecipient(recipientId) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                return yield this.repository.find({
                    where: { recipientId },
                    relations: ['custodyHistory'],
                    order: { createdAt: 'DESC' },
                });
            }
            catch (error) {
                throw new Error(`Failed to find parcels by recipient: ${error.message}`);
            }
        });
    }
    /**
     * Get parcel statistics
     */
    getStatistics() {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const total = yield this.repository.count();
                const statusCounts = yield this.repository
                    .createQueryBuilder('parcel')
                    .select('parcel.status', 'status')
                    .addSelect('COUNT(*)', 'count')
                    .groupBy('parcel.status')
                    .getRawMany();
                const priorityCounts = yield this.repository
                    .createQueryBuilder('parcel')
                    .select('parcel.priority', 'priority')
                    .addSelect('COUNT(*)', 'count')
                    .groupBy('parcel.priority')
                    .getRawMany();
                const byStatus = statusCounts.reduce((acc, item) => {
                    acc[item.status] = parseInt(item.count);
                    return acc;
                }, {});
                const byPriority = priorityCounts.reduce((acc, item) => {
                    acc[item.priority] = parseInt(item.count);
                    return acc;
                }, {});
                return { total, byStatus, byPriority };
            }
            catch (error) {
                throw new Error(`Failed to get parcel statistics: ${error.message}`);
            }
        });
    }
}
//# sourceMappingURL=ParcelRepository.js.map