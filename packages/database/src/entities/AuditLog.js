var _a, _b;
import { __decorate, __metadata } from "tslib";
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, Index } from 'typeorm';
import { AuditAction, AuditDetails } from '@thuranth/shared-types';
let AuditLog = class AuditLog {
};
__decorate([
    PrimaryGeneratedColumn('uuid'),
    __metadata("design:type", String)
], AuditLog.prototype, "id", void 0);
__decorate([
    Column({ name: 'user_id' }),
    Index(),
    __metadata("design:type", String)
], AuditLog.prototype, "userId", void 0);
__decorate([
    Column({
        type: 'enum',
        enum: [
            'CREATE',
            'READ',
            'UPDATE',
            'DELETE',
            'APPROVE',
            'REJECT',
            'OVERRIDE',
            'LOGIN',
            'LOGOUT',
            'CONFIGURATION_CHANGE'
        ]
    }),
    __metadata("design:type", typeof (_a = typeof AuditAction !== "undefined" && AuditAction) === "function" ? _a : Object)
], AuditLog.prototype, "action", void 0);
__decorate([
    Column(),
    __metadata("design:type", String)
], AuditLog.prototype, "resource", void 0);
__decorate([
    Column({ name: 'resource_id' }),
    __metadata("design:type", String)
], AuditLog.prototype, "resourceId", void 0);
__decorate([
    Column({ type: 'jsonb' }),
    __metadata("design:type", typeof (_b = typeof AuditDetails !== "undefined" && AuditDetails) === "function" ? _b : Object)
], AuditLog.prototype, "details", void 0);
__decorate([
    Column({ name: 'ip_address' }),
    __metadata("design:type", String)
], AuditLog.prototype, "ipAddress", void 0);
__decorate([
    Column({ name: 'user_agent', type: 'text' }),
    __metadata("design:type", String)
], AuditLog.prototype, "userAgent", void 0);
__decorate([
    CreateDateColumn({ name: 'timestamp' }),
    __metadata("design:type", Date)
], AuditLog.prototype, "timestamp", void 0);
__decorate([
    Column({ name: 'session_id', nullable: true }),
    __metadata("design:type", String)
], AuditLog.prototype, "sessionId", void 0);
__decorate([
    Column({ name: 'correlation_id', nullable: true }),
    __metadata("design:type", String)
], AuditLog.prototype, "correlationId", void 0);
__decorate([
    Column({ name: 'request_id', nullable: true }),
    __metadata("design:type", String)
], AuditLog.prototype, "requestId", void 0);
AuditLog = __decorate([
    Entity('audit_logs'),
    Index(['userId', 'timestamp']),
    Index(['action', 'timestamp']),
    Index(['resource', 'resourceId']),
    Index(['timestamp'])
], AuditLog);
export { AuditLog };
//# sourceMappingURL=AuditLog.js.map