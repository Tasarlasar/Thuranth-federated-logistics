var _a, _b;
import { __decorate, __metadata } from "tslib";
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, OneToMany, } from 'typeorm';
import { PartnerType, ContractDetails } from '@thuranth/shared-types';
import { User } from './User';
import { Vehicle } from './Vehicle';
import { TrustScoreRecord } from './TrustScoreRecord';
let Partner = class Partner {
};
__decorate([
    PrimaryGeneratedColumn('uuid'),
    __metadata("design:type", String)
], Partner.prototype, "id", void 0);
__decorate([
    Column({ type: 'varchar', length: 200 }),
    __metadata("design:type", String)
], Partner.prototype, "name", void 0);
__decorate([
    Column({
        type: 'enum',
        enum: ['LOGISTICS_PROVIDER', 'DELIVERY_PARTNER', 'WAREHOUSE_OPERATOR'],
    }),
    __metadata("design:type", typeof (_a = typeof PartnerType !== "undefined" && PartnerType) === "function" ? _a : Object)
], Partner.prototype, "type", void 0);
__decorate([
    Column({ type: 'varchar', length: 255, name: 'contact_email' }),
    __metadata("design:type", String)
], Partner.prototype, "contactEmail", void 0);
__decorate([
    Column({ type: 'varchar', length: 20, name: 'contact_phone' }),
    __metadata("design:type", String)
], Partner.prototype, "contactPhone", void 0);
__decorate([
    Column({ type: 'text' }),
    __metadata("design:type", String)
], Partner.prototype, "address", void 0);
__decorate([
    Column({ type: 'decimal', precision: 5, scale: 2, default: 50.00, name: 'trust_score' }),
    __metadata("design:type", Number)
], Partner.prototype, "trustScore", void 0);
__decorate([
    Column({ type: 'boolean', default: true, name: 'is_active' }),
    __metadata("design:type", Boolean)
], Partner.prototype, "isActive", void 0);
__decorate([
    Column({ type: 'jsonb', name: 'contract_details' }),
    __metadata("design:type", typeof (_b = typeof ContractDetails !== "undefined" && ContractDetails) === "function" ? _b : Object)
], Partner.prototype, "contractDetails", void 0);
__decorate([
    CreateDateColumn({ name: 'created_at' }),
    __metadata("design:type", Date)
], Partner.prototype, "createdAt", void 0);
__decorate([
    UpdateDateColumn({ name: 'updated_at' }),
    __metadata("design:type", Date)
], Partner.prototype, "updatedAt", void 0);
__decorate([
    OneToMany(() => User, (user) => user.partner),
    __metadata("design:type", Array)
], Partner.prototype, "users", void 0);
__decorate([
    OneToMany(() => Vehicle, (vehicle) => vehicle.partner),
    __metadata("design:type", Array)
], Partner.prototype, "vehicles", void 0);
__decorate([
    OneToMany(() => TrustScoreRecord, (trustScore) => trustScore.partner),
    __metadata("design:type", Array)
], Partner.prototype, "trustScoreRecords", void 0);
Partner = __decorate([
    Entity('partners')
], Partner);
export { Partner };
//# sourceMappingURL=Partner.js.map