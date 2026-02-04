import { __awaiter } from "tslib";
import { Partner } from '../entities/Partner';
import { BaseRepository } from './BaseRepository';
export class PartnerRepository extends BaseRepository {
    constructor(dataSource) {
        super(Partner, dataSource);
    }
    /**
     * Find partners by type
     */
    findByType(type) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                return yield this.repository.find({
                    where: { type },
                    relations: ['users', 'vehicles'],
                });
            }
            catch (error) {
                throw new Error(`Failed to find partners by type: ${error.message}`);
            }
        });
    }
    /**
     * Find active partners
     */
    findActive() {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                return yield this.repository.find({
                    where: { isActive: true },
                    relations: ['users', 'vehicles'],
                });
            }
            catch (error) {
                throw new Error(`Failed to find active partners: ${error.message}`);
            }
        });
    }
    /**
     * Find partners by trust score range
     */
    findByTrustScoreRange(minScore, maxScore) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                return yield this.repository
                    .createQueryBuilder('partner')
                    .where('partner.trustScore >= :minScore', { minScore })
                    .andWhere('partner.trustScore <= :maxScore', { maxScore })
                    .leftJoinAndSelect('partner.users', 'users')
                    .leftJoinAndSelect('partner.vehicles', 'vehicles')
                    .getMany();
            }
            catch (error) {
                throw new Error(`Failed to find partners by trust score range: ${error.message}`);
            }
        });
    }
    /**
     * Update partner trust score
     */
    updateTrustScore(partnerId, newScore) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                yield this.repository.update(partnerId, {
                    trustScore: newScore,
                    updatedAt: new Date(),
                });
                return yield this.findById(partnerId);
            }
            catch (error) {
                throw new Error(`Failed to update partner trust score: ${error.message}`);
            }
        });
    }
    /**
     * Find partner with full relations
     */
    findByIdWithRelations(id) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                return yield this.repository.findOne({
                    where: { id },
                    relations: [
                        'users',
                        'vehicles',
                        'vehicles.driver',
                        'trustScoreRecords',
                        'trustScoreRecords.evidence',
                    ],
                });
            }
            catch (error) {
                throw new Error(`Failed to find partner with relations: ${error.message}`);
            }
        });
    }
    /**
     * Search partners by name
     */
    searchByName(searchTerm) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                return yield this.repository
                    .createQueryBuilder('partner')
                    .where('partner.name ILIKE :searchTerm', { searchTerm: `%${searchTerm}%` })
                    .andWhere('partner.isActive = :isActive', { isActive: true })
                    .getMany();
            }
            catch (error) {
                throw new Error(`Failed to search partners by name: ${error.message}`);
            }
        });
    }
}
//# sourceMappingURL=PartnerRepository.js.map