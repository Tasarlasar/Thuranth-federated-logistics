var _a, _b;
import { __decorate, __metadata } from "tslib";
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn, } from 'typeorm';
import { CustodyTransferType, GeoLocation, } from '@thuranth/shared-types';
import { Parcel } from './Parcel';
let CustodyRecord = class CustodyRecord {
};
__decorate([
    PrimaryGeneratedColumn('uuid'),
    __metadata("design:type", String)
], CustodyRecord.prototype, "id", void 0);
__decorate([
    Column({ type: 'uuid', name: 'parcel_id' }),
    __metadata("design:type", String)
], CustodyRecord.prototype, "parcelId", void 0);
__decorate([
    Column({ type: 'varchar', length: 255, name: 'from_entity' }),
    __metadata("design:type", String)
], CustodyRecord.prototype, "fromEntity", void 0);
__decorate([
    Column({ type: 'varchar', length: 255, name: 'to_entity' }),
    __metadata("design:type", String)
], CustodyRecord.prototype, "toEntity", void 0);
__decorate([
    Column({
        type: 'enum',
        enum: ['PICKUP', 'DELIVERY', 'CONSOLIDATION', 'RETURN'],
        name: 'transfer_type',
    }),
    __metadata("design:type", typeof (_a = typeof CustodyTransferType !== "undefined" && CustodyTransferType) === "function" ? _a : Object)
], CustodyRecord.prototype, "transferType", void 0);
__decorate([
    Column({ type: 'jsonb' }),
    __metadata("design:type", typeof (_b = typeof GeoLocation !== "undefined" && GeoLocation) === "function" ? _b : Object)
], CustodyRecord.prototype, "location", void 0);
__decorate([
    Column({ type: 'timestamp with time zone', default: () => 'NOW()' }),
    __metadata("design:type", Date)
], CustodyRecord.prototype, "timestamp", void 0);
__decorate([
    Column({ type: 'text', nullable: true }),
    __metadata("design:type", String)
], CustodyRecord.prototype, "signature", void 0);
__decorate([
    Column({ type: 'text', nullable: true }),
    __metadata("design:type", String)
], CustodyRecord.prototype, "photo", void 0);
__decorate([
    Column({ type: 'text', nullable: true }),
    __metadata("design:type", String)
], CustodyRecord.prototype, "notes", void 0);
__decorate([
    Column({ type: 'varchar', length: 255, nullable: true, name: 'blockchain_tx_id' }),
    __metadata("design:type", String)
], CustodyRecord.prototype, "blockchainTxId", void 0);
__decorate([
    CreateDateColumn({ name: 'created_at' }),
    __metadata("design:type", Date)
], CustodyRecord.prototype, "createdAt", void 0);
__decorate([
    ManyToOne(() => Parcel, (parcel) => parcel.custodyHistory),
    JoinColumn({ name: 'parcel_id' }),
    __metadata("design:type", Parcel)
], CustodyRecord.prototype, "parcel", void 0);
CustodyRecord = __decorate([
    Entity('custody_records')
], CustodyRecord);
export { CustodyRecord };
//# sourceMappingURL=CustodyRecord.js.map