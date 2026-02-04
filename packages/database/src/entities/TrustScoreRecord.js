var _a;
import { __decorate, __metadata } from "tslib";
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn, OneToMany, } from 'typeorm';
import { TrustScoreComponents, } from '@thuranth/shared-types';
import { Partner } from './Partner';
import { PerformanceEvidence } from './PerformanceEvidence';
let TrustScoreRecord = class TrustScoreRecord {
};
__decorate([
    PrimaryGeneratedColumn('uuid'),
    __metadata("design:type", String)
], TrustScoreRecord.prototype, "id", void 0);
__decorate([
    Column({ type: 'uuid', name: 'partner_id' }),
    __metadata("design:type", String)
], TrustScoreRecord.prototype, "partnerId", void 0);
__decorate([
    Column({ type: 'decimal', precision: 5, scale: 2 }),
    __metadata("design:type", Number)
], TrustScoreRecord.prototype, "score", void 0);
__decorate([
    Column({ type: 'jsonb' }),
    __metadata("design:type", typeof (_a = typeof TrustScoreComponents !== "undefined" && TrustScoreComponents) === "function" ? _a : Object)
], TrustScoreRecord.prototype, "components", void 0);
__decorate([
    CreateDateColumn({ name: 'calculated_at' }),
    __metadata("design:type", Date)
], TrustScoreRecord.prototype, "calculatedAt", void 0);
__decorate([
    Column({ type: 'timestamp with time zone', name: 'valid_until' }),
    __metadata("design:type", Date)
], TrustScoreRecord.prototype, "validUntil", void 0);
__decorate([
    ManyToOne(() => Partner, (partner) => partner.trustScoreRecords),
    JoinColumn({ name: 'partner_id' }),
    __metadata("design:type", Partner)
], TrustScoreRecord.prototype, "partner", void 0);
__decorate([
    OneToMany(() => PerformanceEvidence, (evidence) => evidence.trustScoreRecord, { cascade: true }),
    __metadata("design:type", Array)
], TrustScoreRecord.prototype, "evidence", void 0);
TrustScoreRecord = __decorate([
    Entity('trust_score_records')
], TrustScoreRecord);
export { TrustScoreRecord };
//# sourceMappingURL=TrustScoreRecord.js.map