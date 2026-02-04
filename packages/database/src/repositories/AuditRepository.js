import { __awaiter, __decorate, __metadata } from "tslib";
import { DataSource } from 'typeorm';
import { Injectable } from '@nestjs/common';
import { AuditLog, ComplianceViolation } from '../entities';
import { BaseRepository } from './BaseRepository';
let AuditRepository = class AuditRepository extends BaseRepository {
    constructor(dataSource) {
        super(AuditLog, dataSource);
        this.complianceViolationRepository = dataSource.getRepository(ComplianceViolation);
    }
    findByQuery(query) {
        return __awaiter(this, void 0, void 0, function* () {
            const queryBuilder = this.repository.createQueryBuilder('audit');
            if (query.userId) {
                queryBuilder.andWhere('audit.userId = :userId', { userId: query.userId });
            }
            if (query.action && query.action.length > 0) {
                queryBuilder.andWhere('audit.action IN (:...actions)', { actions: query.action });
            }
            if (query.resource) {
                queryBuilder.andWhere('audit.resource = :resource', { resource: query.resource });
            }
            if (query.resourceId) {
                queryBuilder.andWhere('audit.resourceId = :resourceId', { resourceId: query.resourceId });
            }
            if (query.dateRange) {
                queryBuilder.andWhere('audit.timestamp BETWEEN :start AND :end', {
                    start: query.dateRange.start,
                    end: query.dateRange.end,
                });
            }
            if (query.ipAddress) {
                queryBuilder.andWhere('audit.ipAddress = :ipAddress', { ipAddress: query.ipAddress });
            }
            if (query.sessionId) {
                queryBuilder.andWhere('audit.sessionId = :sessionId', { sessionId: query.sessionId });
            }
            return queryBuilder
                .orderBy('audit.timestamp', 'DESC')
                .limit(1000) // Prevent excessive results
                .getMany();
        });
    }
    createComplianceViolation(violation) {
        return __awaiter(this, void 0, void 0, function* () {
            const newViolation = this.complianceViolationRepository.create(violation);
            return this.complianceViolationRepository.save(newViolation);
        });
    }
    findComplianceViolations(filters) {
        return __awaiter(this, void 0, void 0, function* () {
            const queryBuilder = this.complianceViolationRepository.createQueryBuilder('violation')
                .leftJoinAndSelect('violation.auditLog', 'auditLog');
            if ((filters === null || filters === void 0 ? void 0 : filters.type) && filters.type.length > 0) {
                queryBuilder.andWhere('violation.type IN (:...types)', { types: filters.type });
            }
            if ((filters === null || filters === void 0 ? void 0 : filters.severity) && filters.severity.length > 0) {
                queryBuilder.andWhere('violation.severity IN (:...severities)', { severities: filters.severity });
            }
            if ((filters === null || filters === void 0 ? void 0 : filters.resolved) !== undefined) {
                if (filters.resolved) {
                    queryBuilder.andWhere('violation.resolvedAt IS NOT NULL');
                }
                else {
                    queryBuilder.andWhere('violation.resolvedAt IS NULL');
                }
            }
            if (filters === null || filters === void 0 ? void 0 : filters.dateRange) {
                queryBuilder.andWhere('violation.detectedAt BETWEEN :start AND :end', {
                    start: filters.dateRange.start,
                    end: filters.dateRange.end,
                });
            }
            return queryBuilder
                .orderBy('violation.detectedAt', 'DESC')
                .getMany();
        });
    }
    resolveComplianceViolation(id, resolution, resolvedBy) {
        return __awaiter(this, void 0, void 0, function* () {
            const violation = yield this.complianceViolationRepository.findOne({ where: { id } });
            if (!violation) {
                return null;
            }
            violation.resolvedAt = new Date();
            violation.resolution = resolution;
            violation.assignedTo = resolvedBy;
            return this.complianceViolationRepository.save(violation);
        });
    }
    getAuditStatistics(dateRange) {
        return __awaiter(this, void 0, void 0, function* () {
            const queryBuilder = this.repository.createQueryBuilder('audit');
            if (dateRange) {
                queryBuilder.where('audit.timestamp BETWEEN :start AND :end', {
                    start: dateRange.start,
                    end: dateRange.end,
                });
            }
            const totalLogs = yield queryBuilder.getCount();
            const actionBreakdown = yield queryBuilder
                .select('audit.action', 'action')
                .addSelect('COUNT(*)', 'count')
                .groupBy('audit.action')
                .getRawMany()
                .then(results => results.reduce((acc, { action, count }) => {
                acc[action] = parseInt(count);
                return acc;
            }, {}));
            const userActivity = yield queryBuilder
                .select('audit.userId', 'userId')
                .addSelect('COUNT(*)', 'count')
                .groupBy('audit.userId')
                .orderBy('count', 'DESC')
                .limit(10)
                .getRawMany()
                .then(results => results.reduce((acc, { userId, count }) => {
                acc[userId] = parseInt(count);
                return acc;
            }, {}));
            const resourceActivity = yield queryBuilder
                .select('audit.resource', 'resource')
                .addSelect('COUNT(*)', 'count')
                .groupBy('audit.resource')
                .orderBy('count', 'DESC')
                .getRawMany()
                .then(results => results.reduce((acc, { resource, count }) => {
                acc[resource] = parseInt(count);
                return acc;
            }, {}));
            return {
                totalLogs,
                actionBreakdown,
                userActivity,
                resourceActivity,
            };
        });
    }
};
AuditRepository = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [DataSource])
], AuditRepository);
export { AuditRepository };
//# sourceMappingURL=AuditRepository.js.map