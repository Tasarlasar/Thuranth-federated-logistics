var _a, _b, _c, _d, _e;
import { __decorate, __metadata } from "tslib";
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, OneToMany, } from 'typeorm';
import { Address, Dimensions, ParcelPriority, ParcelStatus, } from '@thuranth/shared-types';
import { CustodyRecord } from './CustodyRecord';
import { ConsolidationDecision } from './ConsolidationDecision';
let Parcel = class Parcel {
};
__decorate([
    PrimaryGeneratedColumn('uuid'),
    __metadata("design:type", String)
], Parcel.prototype, "id", void 0);
__decorate([
    Column({ type: 'varchar', length: 50, unique: true, name: 'tracking_number' }),
    __metadata("design:type", String)
], Parcel.prototype, "trackingNumber", void 0);
__decorate([
    Column({ type: 'uuid', name: 'sender_id' }),
    __metadata("design:type", String)
], Parcel.prototype, "senderId", void 0);
__decorate([
    Column({ type: 'uuid', name: 'recipient_id' }),
    __metadata("design:type", String)
], Parcel.prototype, "recipientId", void 0);
__decorate([
    Column({ type: 'jsonb', name: 'pickup_location' }),
    __metadata("design:type", typeof (_a = typeof Address !== "undefined" && Address) === "function" ? _a : Object)
], Parcel.prototype, "pickupLocation", void 0);
__decorate([
    Column({ type: 'jsonb', name: 'delivery_location' }),
    __metadata("design:type", typeof (_b = typeof Address !== "undefined" && Address) === "function" ? _b : Object)
], Parcel.prototype, "deliveryLocation", void 0);
__decorate([
    Column({ type: 'jsonb' }),
    __metadata("design:type", typeof (_c = typeof Dimensions !== "undefined" && Dimensions) === "function" ? _c : Object)
], Parcel.prototype, "dimensions", void 0);
__decorate([
    Column({ type: 'decimal', precision: 8, scale: 2 }),
    __metadata("design:type", Number)
], Parcel.prototype, "weight", void 0);
__decorate([
    Column({ type: 'timestamp with time zone', name: 'sla_deadline' }),
    __metadata("design:type", Date)
], Parcel.prototype, "slaDeadline", void 0);
__decorate([
    Column({
        type: 'enum',
        enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'],
    }),
    __metadata("design:type", typeof (_d = typeof ParcelPriority !== "undefined" && ParcelPriority) === "function" ? _d : Object)
], Parcel.prototype, "priority", void 0);
__decorate([
    Column({
        type: 'enum',
        enum: ['PENDING', 'ASSIGNED', 'IN_TRANSIT', 'DELIVERED', 'FAILED'],
        default: 'PENDING',
    }),
    __metadata("design:type", typeof (_e = typeof ParcelStatus !== "undefined" && ParcelStatus) === "function" ? _e : Object)
], Parcel.prototype, "status", void 0);
__decorate([
    Column({ type: 'text', nullable: true, name: 'special_instructions' }),
    __metadata("design:type", String)
], Parcel.prototype, "specialInstructions", void 0);
__decorate([
    Column({ type: 'decimal', precision: 12, scale: 2, nullable: true }),
    __metadata("design:type", Number)
], Parcel.prototype, "value", void 0);
__decorate([
    CreateDateColumn({ name: 'created_at' }),
    __metadata("design:type", Date)
], Parcel.prototype, "createdAt", void 0);
__decorate([
    UpdateDateColumn({ name: 'updated_at' }),
    __metadata("design:type", Date)
], Parcel.prototype, "updatedAt", void 0);
__decorate([
    OneToMany(() => CustodyRecord, (custodyRecord) => custodyRecord.parcel, { cascade: true }),
    __metadata("design:type", Array)
], Parcel.prototype, "custodyHistory", void 0);
__decorate([
    OneToMany(() => ConsolidationDecision, (decision) => decision.parcel),
    __metadata("design:type", Array)
], Parcel.prototype, "consolidationDecisions", void 0);
Parcel = __decorate([
    Entity('parcels')
], Parcel);
export { Parcel };
//# sourceMappingURL=Parcel.js.map