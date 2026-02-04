import { __awaiter } from "tslib";
export class BaseRepository {
    constructor(entity, dataSource) {
        this.dataSource = dataSource;
        this.repository = dataSource.getRepository(entity);
    }
    /**
     * Create a new entity
     */
    create(data) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const entity = this.repository.create(data);
                const saved = yield this.repository.save(entity);
                return Array.isArray(saved) ? saved[0] : saved;
            }
            catch (error) {
                throw new Error(`Failed to create entity: ${error.message}`);
            }
        });
    }
    /**
     * Find entity by ID
     */
    findById(id) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                return yield this.repository.findOne({ where: { id } });
            }
            catch (error) {
                throw new Error(`Failed to find entity by ID: ${error.message}`);
            }
        });
    }
    /**
     * Find all entities with optional pagination
     */
    findAll(pagination) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const queryBuilder = this.repository.createQueryBuilder('entity');
                if (pagination) {
                    const { page, limit, sortBy, sortOrder } = pagination;
                    const skip = (page - 1) * limit;
                    queryBuilder.skip(skip).take(limit);
                    if (sortBy) {
                        queryBuilder.orderBy(`entity.${sortBy}`, sortOrder || 'ASC');
                    }
                }
                const [items, total] = yield queryBuilder.getManyAndCount();
                const totalPages = pagination ? Math.ceil(total / pagination.limit) : 1;
                return {
                    items,
                    total,
                    page: (pagination === null || pagination === void 0 ? void 0 : pagination.page) || 1,
                    limit: (pagination === null || pagination === void 0 ? void 0 : pagination.limit) || total,
                    totalPages,
                };
            }
            catch (error) {
                throw new Error(`Failed to find entities: ${error.message}`);
            }
        });
    }
    /**
     * Update entity by ID
     */
    update(id, data) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                yield this.repository.update(id, data);
                return yield this.findById(id);
            }
            catch (error) {
                throw new Error(`Failed to update entity: ${error.message}`);
            }
        });
    }
    /**
     * Delete entity by ID
     */
    delete(id) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const result = yield this.repository.delete(id);
                return result.affected > 0;
            }
            catch (error) {
                throw new Error(`Failed to delete entity: ${error.message}`);
            }
        });
    }
    /**
     * Execute operation within a transaction
     */
    withTransaction(operation) {
        return __awaiter(this, void 0, void 0, function* () {
            const queryRunner = this.dataSource.createQueryRunner();
            yield queryRunner.connect();
            yield queryRunner.startTransaction();
            try {
                const result = yield operation(queryRunner);
                yield queryRunner.commitTransaction();
                return result;
            }
            catch (error) {
                yield queryRunner.rollbackTransaction();
                throw error;
            }
            finally {
                yield queryRunner.release();
            }
        });
    }
    /**
     * Check if entity exists by ID
     */
    exists(id) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const count = yield this.repository.count({ where: { id } });
                return count > 0;
            }
            catch (error) {
                throw new Error(`Failed to check entity existence: ${error.message}`);
            }
        });
    }
    /**
     * Count entities with optional conditions
     */
    count(conditions) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                return yield this.repository.count({ where: conditions });
            }
            catch (error) {
                throw new Error(`Failed to count entities: ${error.message}`);
            }
        });
    }
}
//# sourceMappingURL=BaseRepository.js.map