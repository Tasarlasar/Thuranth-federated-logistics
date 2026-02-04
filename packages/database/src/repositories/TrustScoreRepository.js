import { __awaiter } from "tslib";
import { TrustScoreRecord } from '../entities/TrustScoreRecord';
import { BaseRepository } from './BaseRepository';
export class TrustScoreRepository extends BaseRepository {
    constructor(dataSource) {
        super(TrustScoreRecord, dataSource);
    }
    /**
     * Find current trust score for partner
     */
    findCurrentByPartner(partnerId) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                return yield this.repository
                    .createQueryBuilder('trustScore')
                    .leftJoinAndSelect('trustScore.evidence', 'evidence')
                    .leftJoinAndSelect('trustScore.partner', 'partner')
                    .where('trustScore.partnerId = :partnerId', { partnerId })
                    .andWhere('trustScore.validUntil > :now', { now: new Date() })
                    .orderBy('trustScore.calculatedAt', 'DESC')
                    .getOne();
            }
            catch (error) {
                throw new Error(`Failed to find current trust score: ${error.message}`);
            }
        });
    }
    /**
     * Find trust score history for partner
     */
    findHistoryByPartner(partnerId_1) {
        return __awaiter(this, arguments, void 0, function* (partnerId, limit = 10) {
            try {
                return yield this.repository
                    .createQueryBuilder('trustScore')
                    .leftJoinAndSelect('trustScore.evidence', 'evidence')
                    .where('trustScore.partnerId = :partnerId', { partnerId })
                    .orderBy('trustScore.calculatedAt', 'DESC')
                    .limit(limit)
                    .getMany();
            }
            catch (error) {
                throw new Error(`Failed to find trust score history: ${error.message}`);
            }
        });
    }
    /**
     * Find partners by trust score range
     */
    findByScoreRange(minScore, maxScore) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                return yield this.repository
                    .createQueryBuilder('trustScore')
                    .leftJoinAndSelect('trustScore.partner', 'partner')
                    .leftJoinAndSelect('trustScore.evidence', 'evidence')
                    .where('trustScore.score >= :minScore', { minScore })
                    .andWhere('trustScore.score <= :maxScore', { maxScore })
                    .andWhere('trustScore.validUntil > :now', { now: new Date() })
                    .orderBy('trustScore.score', 'DESC')
                    .getMany();
            }
            catch (error) {
                throw new Error(`Failed to find trust scores by range: ${error.message}`);
            }
        });
    }
    /**
     * Find expired trust scores
     */
    findExpired() {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                return yield this.repository
                    .createQueryBuilder('trustScore')
                    .leftJoinAndSelect('trustScore.partner', 'partner')
                    .where('trustScore.validUntil <= :now', { now: new Date() })
                    .orderBy('trustScore.validUntil', 'ASC')
                    .getMany();
            }
            catch (error) {
                throw new Error(`Failed to find expired trust scores: ${error.message}`);
            }
        });
    }
    /**
     * Create new trust score record
     */
    createWithEvidence(trustScoreData, evidenceData) {
        return __awaiter(this, void 0, void 0, function* () {
            return yield this.withTransaction((queryRunner) => __awaiter(this, void 0, void 0, function* () {
                try {
                    // Create trust score record
                    const trustScoreRepo = queryRunner.manager.getRepository(TrustScoreRecord);
                    const trustScore = trustScoreRepo.create(trustScoreData);
                    const savedTrustScore = yield trustScoreRepo.save(trustScore);
                    // Create evidence records
                    if (evidenceData.length > 0) {
                        const evidenceRepo = queryRunner.manager.getRepository('PerformanceEvidence');
                        const evidenceRecords = evidenceData.map(evidence => (Object.assign(Object.assign({}, evidence), { trustScoreRecordId: savedTrustScore.id, partnerId: savedTrustScore.partnerId })));
                        yield evidenceRepo.save(evidenceRecords);
                    }
                    // Return with relations
                    return yield trustScoreRepo.findOne({
                        where: { id: savedTrustScore.id },
                        relations: ['evidence', 'partner'],
                    });
                }
                catch (error) {
                    throw new Error(`Failed to create trust score with evidence: ${error.message}`);
                }
            }));
        });
    }
    /**
     * Get trust score statistics
     */
    getStatistics() {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const totalRecords = yield this.repository.count();
                const avgScore = yield this.repository
                    .createQueryBuilder('trustScore')
                    .select('AVG(trustScore.score)', 'average')
                    .where('trustScore.validUntil > :now', { now: new Date() })
                    .getRawOne();
                const activeRecords = yield this.repository.count({
                    where: {
                        validUntil: new Date(), // This needs proper date comparison
                    },
                });
                const expiredRecords = totalRecords - activeRecords;
                // Score distribution
                const distribution = yield this.repository
                    .createQueryBuilder('trustScore')
                    .select(`
          CASE 
            WHEN score >= 90 THEN '90-100'
            WHEN score >= 80 THEN '80-89'
            WHEN score >= 70 THEN '70-79'
            WHEN score >= 60 THEN '60-69'
            WHEN score >= 50 THEN '50-59'
            ELSE '0-49'
          END as range
        `)
                    .addSelect('COUNT(*)', 'count')
                    .where('trustScore.validUntil > :now', { now: new Date() })
                    .groupBy('range')
                    .getRawMany();
                const scoreDistribution = distribution.map(item => ({
                    range: item.range,
                    count: parseInt(item.count),
                }));
                return {
                    totalRecords,
                    averageScore: parseFloat(avgScore.average) || 0,
                    scoreDistribution,
                    activeRecords,
                    expiredRecords,
                };
            }
            catch (error) {
                throw new Error(`Failed to get trust score statistics: ${error.message}`);
            }
        });
    }
    /**
     * Calculate trend for partner
     */
    calculateTrend(partnerId_1) {
        return __awaiter(this, arguments, void 0, function* (partnerId, days = 30) {
            try {
                const cutoffDate = new Date();
                cutoffDate.setDate(cutoffDate.getDate() - days);
                const scores = yield this.repository
                    .createQueryBuilder('trustScore')
                    .select(['trustScore.score', 'trustScore.calculatedAt'])
                    .where('trustScore.partnerId = :partnerId', { partnerId })
                    .andWhere('trustScore.calculatedAt >= :cutoffDate', { cutoffDate })
                    .orderBy('trustScore.calculatedAt', 'ASC')
                    .getMany();
                if (scores.length < 2) {
                    return 'STABLE';
                }
                const firstScore = scores[0].score;
                const lastScore = scores[scores.length - 1].score;
                const difference = lastScore - firstScore;
                if (difference > 5) {
                    return 'IMPROVING';
                }
                else if (difference < -5) {
                    return 'DECLINING';
                }
                else {
                    return 'STABLE';
                }
            }
            catch (error) {
                throw new Error(`Failed to calculate trust score trend: ${error.message}`);
            }
        });
    }
}
//# sourceMappingURL=TrustScoreRepository.js.map