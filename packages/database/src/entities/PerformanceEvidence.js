var _a;
import { __decorate, __metadata } from "tslib";
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn, } from 'typeorm';
import { EvidenceType, } from '@thuranth/shared-types';
import { TrustScoreRecord } from './TrustScoreRecord';
import { Partner } from './Partner';
let PerformanceEvidence = class PerformanceEvidence {
};
__decorate([
    PrimaryGeneratedColumn('uuid'),
    __metadata("design:type", String)
], PerformanceEvidence.prototype, "id", void 0);
__decorate([
    Column({ type: 'uuid', name: 'trust_score_record_id' }),
    __metadata("design:type", String)
], PerformanceEvidence.prototype, "trustScoreRecordId", void 0);
__decorate([
    Column({ type: 'uuid', name: 'partner_id' }),
    __metadata("design:type", String)
], PerformanceEvidence.prototype, "partnerId", void 0);
__decorate([
    Column({
        type: 'enum',
        enum: [
            'ON_TIME_DELIVERY',
            'SLA_COMPLIANCE',
            'ACCEPTANCE_RATE',
            'COMPLETION_RATE',
            'CUSTOMER_FEEDBACK',
            'DAMAGE_RATE',
            'RESPONSE_TIME',
            'COMMUNICATION_QUALITY',
        ],
    }),
    __metadata("design:type", typeof (_a = typeof EvidenceType !== "undefined" && EvidenceType) === "function" ? _a : Object)
], PerformanceEvidence.prototype, "type", void 0);
__decorate([
    Column({ type: 'decimal', precision: 5, scale: 2 }),
    __metadata("design:type", Number)
], PerformanceEvidence.prototype, "value", void 0);
__decorate([
    Column({ type: 'decimal', precision: 3, scale: 2 }),
    __metadata("design:type", Number)
], PerformanceEvidence.prototype, "weight", void 0);
__decorate([
    Column({ type: 'timestamp with time zone' }),
    __metadata("design:type", Date)
], PerformanceEvidence.prototype, "timestamp", void 0);
__decorate([
    Column({ type: 'text' }),
    __metadata("design:type", String)
], PerformanceEvidence.prototype, "description", void 0);
__decorate([
    Column({ type: 'varchar', length: 100 }),
    __metadata("design:type", String)
], PerformanceEvidence.prototype, "source", void 0);
__decorate([
    CreateDateColumn({ name: 'created_at' }),
    __metadata("design:type", Date)
], PerformanceEvidence.prototype, "createdAt", void 0);
__decorate([
    ManyToOne(() => TrustScoreRecord, (trustScore) => trustScore.evidence),
    JoinColumn({ name: 'trust_score_record_id' }),
    __metadata("design:type", TrustScoreRecord)
], PerformanceEvidence.prototype, "trustScoreRecord", void 0);
__decorate([
    ManyToOne(() => Partner),
    JoinColumn({ name: 'partner_id' }),
    __metadata("design:type", Partner)
], PerformanceEvidence.prototype, "partner", void 0);
PerformanceEvidence = __decorate([
    Entity('performance_evidence')
], PerformanceEvidence);
export { PerformanceEvidence };
//# sourceMappingURL=PerformanceEvidence.js.map