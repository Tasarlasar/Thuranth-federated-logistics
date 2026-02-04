var _a, _b, _c, _d;
import { __decorate, __metadata } from "tslib";
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn, } from 'typeorm';
import { DecisionType, ConstraintAnalysis, CostSavings, RiskProfile, } from '@thuranth/shared-types';
import { Parcel } from './Parcel';
import { Vehicle } from './Vehicle';
import { User } from './User';
let ConsolidationDecision = class ConsolidationDecision {
};
__decorate([
    PrimaryGeneratedColumn('uuid'),
    __metadata("design:type", String)
], ConsolidationDecision.prototype, "id", void 0);
__decorate([
    Column({ type: 'uuid', name: 'request_id' }),
    __metadata("design:type", String)
], ConsolidationDecision.prototype, "requestId", void 0);
__decorate([
    Column({ type: 'uuid', name: 'parcel_id' }),
    __metadata("design:type", String)
], ConsolidationDecision.prototype, "parcelId", void 0);
__decorate([
    Column({ type: 'uuid', nullable: true, name: 'vehicle_id' }),
    __metadata("design:type", String)
], ConsolidationDecision.prototype, "vehicleId", void 0);
__decorate([
    Column({ type: 'uuid', name: 'requested_by' }),
    __metadata("design:type", String)
], ConsolidationDecision.prototype, "requestedBy", void 0);
__decorate([
    Column({ type: 'uuid', nullable: true, name: 'approved_by' }),
    __metadata("design:type", String)
], ConsolidationDecision.prototype, "approvedBy", void 0);
__decorate([
    Column({
        type: 'enum',
        enum: ['APPROVE', 'REJECT', 'PENDING'],
    }),
    __metadata("design:type", typeof (_a = typeof DecisionType !== "undefined" && DecisionType) === "function" ? _a : Object)
], ConsolidationDecision.prototype, "decision", void 0);
__decorate([
    Column({ type: 'jsonb', name: 'constraint_analysis' }),
    __metadata("design:type", typeof (_b = typeof ConstraintAnalysis !== "undefined" && ConstraintAnalysis) === "function" ? _b : Object)
], ConsolidationDecision.prototype, "constraintAnalysis", void 0);
__decorate([
    Column({ type: 'decimal', precision: 5, scale: 2, name: 'confidence_score' }),
    __metadata("design:type", Number)
], ConsolidationDecision.prototype, "confidenceScore", void 0);
__decorate([
    Column({ type: 'jsonb', nullable: true, name: 'estimated_savings' }),
    __metadata("design:type", typeof (_c = typeof CostSavings !== "undefined" && CostSavings) === "function" ? _c : Object)
], ConsolidationDecision.prototype, "estimatedSavings", void 0);
__decorate([
    Column({ type: 'jsonb', name: 'risk_assessment' }),
    __metadata("design:type", typeof (_d = typeof RiskProfile !== "undefined" && RiskProfile) === "function" ? _d : Object)
], ConsolidationDecision.prototype, "riskAssessment", void 0);
__decorate([
    Column({ type: 'text', nullable: true, name: 'override_reason' }),
    __metadata("design:type", String)
], ConsolidationDecision.prototype, "overrideReason", void 0);
__decorate([
    Column({ type: 'boolean', default: false, name: 'shadow_mode' }),
    __metadata("design:type", Boolean)
], ConsolidationDecision.prototype, "shadowMode", void 0);
__decorate([
    Column({ type: 'timestamp with time zone', nullable: true, name: 'executed_at' }),
    __metadata("design:type", Date)
], ConsolidationDecision.prototype, "executedAt", void 0);
__decorate([
    Column({ type: 'timestamp with time zone', nullable: true, name: 'approved_at' }),
    __metadata("design:type", Date)
], ConsolidationDecision.prototype, "approvedAt", void 0);
__decorate([
    CreateDateColumn({ name: 'created_at' }),
    __metadata("design:type", Date)
], ConsolidationDecision.prototype, "createdAt", void 0);
__decorate([
    ManyToOne(() => Parcel, (parcel) => parcel.consolidationDecisions),
    JoinColumn({ name: 'parcel_id' }),
    __metadata("design:type", Parcel)
], ConsolidationDecision.prototype, "parcel", void 0);
__decorate([
    ManyToOne(() => Vehicle, (vehicle) => vehicle.consolidationDecisions, { nullable: true }),
    JoinColumn({ name: 'vehicle_id' }),
    __metadata("design:type", Vehicle)
], ConsolidationDecision.prototype, "vehicle", void 0);
__decorate([
    ManyToOne(() => User, (user) => user.requestedDecisions),
    JoinColumn({ name: 'requested_by' }),
    __metadata("design:type", User)
], ConsolidationDecision.prototype, "requestedByUser", void 0);
__decorate([
    ManyToOne(() => User, (user) => user.approvedDecisions, { nullable: true }),
    JoinColumn({ name: 'approved_by' }),
    __metadata("design:type", User)
], ConsolidationDecision.prototype, "approvedByUser", void 0);
ConsolidationDecision = __decorate([
    Entity('consolidation_decisions')
], ConsolidationDecision);
export { ConsolidationDecision };
//# sourceMappingURL=ConsolidationDecision.js.map