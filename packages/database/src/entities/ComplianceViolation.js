var _a, _b;
import { __decorate, __metadata } from "tslib";
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn, Index } from 'typeorm';
import { ViolationType, ViolationSeverity } from '@thuranth/shared-types';
import { AuditLog } from './AuditLog';
let ComplianceViolation = class ComplianceViolation {
};
__decorate([
    PrimaryGeneratedColumn('uuid'),
    __metadata("design:type", String)
], ComplianceViolation.prototype, "id", void 0);
__decorate([
    Column({
        type: 'enum',
        enum: [
            'UNAUTHORIZED_ACCESS',
            'DATA_MODIFICATION',
            'SLA_VIOLATION',
            'POLICY_BREACH',
            'SECURITY_INCIDENT'
        ]
    }),
    __metadata("design:type", typeof (_a = typeof ViolationType !== "undefined" && ViolationType) === "function" ? _a : Object)
], ComplianceViolation.prototype, "type", void 0);
__decorate([
    Column({
        type: 'enum',
        enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']
    }),
    __metadata("design:type", typeof (_b = typeof ViolationSeverity !== "undefined" && ViolationSeverity) === "function" ? _b : Object)
], ComplianceViolation.prototype, "severity", void 0);
__decorate([
    Column({ type: 'text' }),
    __metadata("design:type", String)
], ComplianceViolation.prototype, "description", void 0);
__decorate([
    Column({ name: 'audit_log_id' }),
    __metadata("design:type", String)
], ComplianceViolation.prototype, "auditLogId", void 0);
__decorate([
    ManyToOne(() => AuditLog),
    JoinColumn({ name: 'audit_log_id' }),
    __metadata("design:type", AuditLog)
], ComplianceViolation.prototype, "auditLog", void 0);
__decorate([
    CreateDateColumn({ name: 'detected_at' }),
    __metadata("design:type", Date)
], ComplianceViolation.prototype, "detectedAt", void 0);
__decorate([
    Column({ name: 'resolved_at', nullable: true }),
    __metadata("design:type", Date)
], ComplianceViolation.prototype, "resolvedAt", void 0);
__decorate([
    Column({ type: 'text', nullable: true }),
    __metadata("design:type", String)
], ComplianceViolation.prototype, "resolution", void 0);
__decorate([
    Column({ name: 'assigned_to', nullable: true }),
    __metadata("design:type", String)
], ComplianceViolation.prototype, "assignedTo", void 0);
__decorate([
    UpdateDateColumn({ name: 'updated_at' }),
    __metadata("design:type", Date)
], ComplianceViolation.prototype, "updatedAt", void 0);
ComplianceViolation = __decorate([
    Entity('compliance_violations'),
    Index(['type', 'severity']),
    Index(['detectedAt']),
    Index(['resolvedAt'])
], ComplianceViolation);
export { ComplianceViolation };
//# sourceMappingURL=ComplianceViolation.js.map