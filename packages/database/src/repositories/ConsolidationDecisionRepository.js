import { __awaiter } from "tslib";
import { ConsolidationDecision } from '../entities/ConsolidationDecision';
import { BaseRepository } from './BaseRepository';
export class ConsolidationDecisionRepository extends BaseRepository {
    constructor(dataSource) {
        super(ConsolidationDecision, dataSource);
    }
    /**
     * Find decisions by status
     */
    findByDecision(decision) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                return yield this.repository.find({
                    where: { decision },
                    relations: ['parcel', 'vehicle', 'requestedByUser', 'approvedByUser'],
                    order: { createdAt: 'DESC' },
                });
            }
            catch (error) {
                throw new Error(`Failed to find decisions by status: ${error.message}`);
            }
        });
    }
    /**
     * Find pending decisions
     */
    findPendingDecisions() {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                return yield this.repository.find({
                    where: { decision: 'PENDING' },
                    relations: ['parcel', 'vehicle', 'requestedByUser'],
                    order: { createdAt: 'ASC' },
                });
            }
            catch (error) {
                throw new Error(`Failed to find pending decisions: ${error.message}`);
            }
        });
    }
    /**
     * Find decisions by parcel
     */
    findByParcel(parcelId) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                return yield this.repository.find({
                    where: { parcelId },
                    relations: ['parcel', 'vehicle', 'requestedByUser', 'approvedByUser'],
                    order: { createdAt: 'DESC' },
                });
            }
            catch (error) {
                throw new Error(`Failed to find decisions by parcel: ${error.message}`);
            }
        });
    }
    /**
     * Find decisions by vehicle
     */
    findByVehicle(vehicleId) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                return yield this.repository.find({
                    where: { vehicleId },
                    relations: ['parcel', 'vehicle', 'requestedByUser', 'approvedByUser'],
                    order: { createdAt: 'DESC' },
                });
            }
            catch (error) {
                throw new Error(`Failed to find decisions by vehicle: ${error.message}`);
            }
        });
    }
    /**
     * Find decisions by user (requested by)
     */
    findByRequestedBy(userId) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                return yield this.repository.find({
                    where: { requestedBy: userId },
                    relations: ['parcel', 'vehicle', 'requestedByUser', 'approvedByUser'],
                    order: { createdAt: 'DESC' },
                });
            }
            catch (error) {
                throw new Error(`Failed to find decisions by requested user: ${error.message}`);
            }
        });
    }
    /**
     * Find decisions by approver
     */
    findByApprovedBy(userId) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                return yield this.repository.find({
                    where: { approvedBy: userId },
                    relations: ['parcel', 'vehicle', 'requestedByUser', 'approvedByUser'],
                    order: { createdAt: 'DESC' },
                });
            }
            catch (error) {
                throw new Error(`Failed to find decisions by approver: ${error.message}`);
            }
        });
    }
    /**
     * Approve decision
     */
    approveDecision(decisionId, approvedBy, overrideReason) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                yield this.repository.update(decisionId, {
                    decision: 'APPROVE',
                    approvedBy,
                    approvedAt: new Date(),
                    overrideReason: overrideReason || null,
                });
                return yield this.findById(decisionId);
            }
            catch (error) {
                throw new Error(`Failed to approve decision: ${error.message}`);
            }
        });
    }
    /**
     * Reject decision
     */
    rejectDecision(decisionId, approvedBy, reason) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                yield this.repository.update(decisionId, {
                    decision: 'REJECT',
                    approvedBy,
                    approvedAt: new Date(),
                    overrideReason: reason,
                });
                return yield this.findById(decisionId);
            }
            catch (error) {
                throw new Error(`Failed to reject decision: ${error.message}`);
            }
        });
    }
    /**
     * Execute decision
     */
    executeDecision(decisionId) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const decision = yield this.findById(decisionId);
                if (!decision) {
                    throw new Error('Decision not found');
                }
                if (decision.decision !== 'APPROVE') {
                    throw new Error('Only approved decisions can be executed');
                }
                yield this.repository.update(decisionId, {
                    executedAt: new Date(),
                });
                return yield this.findById(decisionId);
            }
            catch (error) {
                throw new Error(`Failed to execute decision: ${error.message}`);
            }
        });
    }
    /**
     * Find shadow mode decisions
     */
    findShadowModeDecisions() {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                return yield this.repository.find({
                    where: { shadowMode: true },
                    relations: ['parcel', 'vehicle', 'requestedByUser', 'approvedByUser'],
                    order: { createdAt: 'DESC' },
                });
            }
            catch (error) {
                throw new Error(`Failed to find shadow mode decisions: ${error.message}`);
            }
        });
    }
    /**
     * Search decisions with filters
     */
    searchWithFilters(filters) {
        return __awaiter(this, void 0, void 0, function* () {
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
                return yield queryBuilder
                    .orderBy('decision.createdAt', 'DESC')
                    .getMany();
            }
            catch (error) {
                throw new Error(`Failed to search decisions with filters: ${error.message}`);
            }
        });
    }
    /**
     * Get decision statistics
     */
    getStatistics() {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const total = yield this.repository.count();
                const decisionCounts = yield this.repository
                    .createQueryBuilder('decision')
                    .select('decision.decision', 'decision')
                    .addSelect('COUNT(*)', 'count')
                    .groupBy('decision.decision')
                    .getRawMany();
                const avgConfidence = yield this.repository
                    .createQueryBuilder('decision')
                    .select('AVG(decision.confidenceScore)', 'average')
                    .getRawOne();
                const shadowModeCount = yield this.repository.count({ where: { shadowMode: true } });
                const byDecision = decisionCounts.reduce((acc, item) => {
                    acc[item.decision] = parseInt(item.count);
                    return acc;
                }, {});
                return {
                    total,
                    byDecision,
                    averageConfidenceScore: parseFloat(avgConfidence.average) || 0,
                    shadowModeCount,
                };
            }
            catch (error) {
                throw new Error(`Failed to get decision statistics: ${error.message}`);
            }
        });
    }
}
//# sourceMappingURL=ConsolidationDecisionRepository.js.map