import { __awaiter } from "tslib";
import { DataSource } from 'typeorm';
import 'reflect-metadata';
import * as entities from './entities';
import * as repositories from './repositories';
export class DatabaseManager {
    constructor(config) {
        this.dataSource = new DataSource({
            type: 'postgres',
            host: config.host,
            port: config.port,
            username: config.username,
            password: config.password,
            database: config.database,
            ssl: config.ssl,
            synchronize: config.synchronize || false,
            logging: config.logging || false,
            entities: Object.values(entities),
            migrations: ['src/migrations/*.sql'],
            subscribers: [],
            extra: {
                max: config.maxConnections || 20,
                acquireTimeoutMillis: config.acquireTimeout || 60000,
                timeout: config.timeout || 60000,
                releaseTimeoutMillis: config.releaseTimeout || 60000,
            },
        });
    }
    /**
     * Initialize database connection and repositories
     */
    initialize() {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                yield this.dataSource.initialize();
                console.log('Database connection established successfully');
                // Initialize repositories
                this.repositories = {
                    partner: new repositories.PartnerRepository(this.dataSource),
                    vehicle: new repositories.VehicleRepository(this.dataSource),
                    parcel: new repositories.ParcelRepository(this.dataSource),
                    consolidationDecision: new repositories.ConsolidationDecisionRepository(this.dataSource),
                    trustScore: new repositories.TrustScoreRepository(this.dataSource),
                };
                console.log('Database repositories initialized successfully');
            }
            catch (error) {
                console.error('Failed to initialize database:', error);
                throw error;
            }
        });
    }
    /**
     * Close database connection
     */
    close() {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                yield this.dataSource.destroy();
                console.log('Database connection closed successfully');
            }
            catch (error) {
                console.error('Failed to close database connection:', error);
                throw error;
            }
        });
    }
    /**
     * Get data source for advanced operations
     */
    getDataSource() {
        return this.dataSource;
    }
    /**
     * Get all repositories
     */
    getRepositories() {
        if (!this.repositories) {
            throw new Error('Database not initialized. Call initialize() first.');
        }
        return this.repositories;
    }
    /**
     * Check database connection health
     */
    healthCheck() {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                yield this.dataSource.query('SELECT 1');
                return true;
            }
            catch (error) {
                console.error('Database health check failed:', error);
                return false;
            }
        });
    }
    /**
     * Run database migrations
     */
    runMigrations() {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                yield this.dataSource.runMigrations();
                console.log('Database migrations completed successfully');
            }
            catch (error) {
                console.error('Failed to run database migrations:', error);
                throw error;
            }
        });
    }
    /**
     * Revert last migration
     */
    revertLastMigration() {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                yield this.dataSource.undoLastMigration();
                console.log('Last migration reverted successfully');
            }
            catch (error) {
                console.error('Failed to revert last migration:', error);
                throw error;
            }
        });
    }
    /**
     * Create a query runner for manual transaction management
     */
    createQueryRunner() {
        return this.dataSource.createQueryRunner();
    }
}
// Export singleton instance creator
export function createDatabaseManager(config) {
    return new DatabaseManager(config);
}
// Export all entities and repositories
export * from './entities';
export * from './repositories';
//# sourceMappingURL=database.js.map