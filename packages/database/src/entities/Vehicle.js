var _a, _b, _c, _d;
import { __decorate, __metadata } from "tslib";
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn, OneToMany, } from 'typeorm';
import { VehicleType, VehicleStatus, GeoLocation, RouteInfo, } from '@thuranth/shared-types';
import { Driver } from './Driver';
import { Partner } from './Partner';
import { ConsolidationDecision } from './ConsolidationDecision';
let Vehicle = class Vehicle {
    // Computed capacity property
    get capacity() {
        return {
            maxWeight: this.maxWeight,
            maxVolume: this.maxVolume,
            currentWeight: this.currentWeight,
            currentVolume: this.currentVolume,
        };
    }
};
__decorate([
    PrimaryGeneratedColumn('uuid'),
    __metadata("design:type", String)
], Vehicle.prototype, "id", void 0);
__decorate([
    Column({ type: 'uuid', name: 'driver_id' }),
    __metadata("design:type", String)
], Vehicle.prototype, "driverId", void 0);
__decorate([
    Column({ type: 'uuid', name: 'partner_id' }),
    __metadata("design:type", String)
], Vehicle.prototype, "partnerId", void 0);
__decorate([
    Column({
        type: 'enum',
        enum: ['2W', '4W'],
    }),
    __metadata("design:type", typeof (_a = typeof VehicleType !== "undefined" && VehicleType) === "function" ? _a : Object)
], Vehicle.prototype, "type", void 0);
__decorate([
    Column({ type: 'varchar', length: 20, unique: true, name: 'license_plate' }),
    __metadata("design:type", String)
], Vehicle.prototype, "licensePlate", void 0);
__decorate([
    Column({ type: 'decimal', precision: 8, scale: 2, name: 'max_weight' }),
    __metadata("design:type", Number)
], Vehicle.prototype, "maxWeight", void 0);
__decorate([
    Column({ type: 'decimal', precision: 12, scale: 2, name: 'max_volume' }),
    __metadata("design:type", Number)
], Vehicle.prototype, "maxVolume", void 0);
__decorate([
    Column({ type: 'decimal', precision: 8, scale: 2, default: 0, name: 'current_weight' }),
    __metadata("design:type", Number)
], Vehicle.prototype, "currentWeight", void 0);
__decorate([
    Column({ type: 'decimal', precision: 12, scale: 2, default: 0, name: 'current_volume' }),
    __metadata("design:type", Number)
], Vehicle.prototype, "currentVolume", void 0);
__decorate([
    Column({ type: 'jsonb', name: 'current_location' }),
    __metadata("design:type", typeof (_b = typeof GeoLocation !== "undefined" && GeoLocation) === "function" ? _b : Object)
], Vehicle.prototype, "currentLocation", void 0);
__decorate([
    Column({
        type: 'enum',
        enum: ['IDLE', 'ACTIVE', 'MAINTENANCE', 'OFFLINE'],
        default: 'IDLE',
    }),
    __metadata("design:type", typeof (_c = typeof VehicleStatus !== "undefined" && VehicleStatus) === "function" ? _c : Object)
], Vehicle.prototype, "status", void 0);
__decorate([
    Column({ type: 'jsonb', nullable: true, name: 'current_route' }),
    __metadata("design:type", typeof (_d = typeof RouteInfo !== "undefined" && RouteInfo) === "function" ? _d : Object)
], Vehicle.prototype, "currentRoute", void 0);
__decorate([
    Column({ type: 'uuid', array: true, default: '{}', name: 'assigned_parcels' }),
    __metadata("design:type", Array)
], Vehicle.prototype, "assignedParcels", void 0);
__decorate([
    Column({ type: 'decimal', precision: 5, scale: 2, default: 50.00, name: 'trust_score' }),
    __metadata("design:type", Number)
], Vehicle.prototype, "trustScore", void 0);
__decorate([
    Column({ type: 'timestamp with time zone', default: () => 'NOW()', name: 'last_location_update' }),
    __metadata("design:type", Date)
], Vehicle.prototype, "lastLocationUpdate", void 0);
__decorate([
    CreateDateColumn({ name: 'created_at' }),
    __metadata("design:type", Date)
], Vehicle.prototype, "createdAt", void 0);
__decorate([
    UpdateDateColumn({ name: 'updated_at' }),
    __metadata("design:type", Date)
], Vehicle.prototype, "updatedAt", void 0);
__decorate([
    ManyToOne(() => Driver, (driver) => driver.vehicles),
    JoinColumn({ name: 'driver_id' }),
    __metadata("design:type", Driver)
], Vehicle.prototype, "driver", void 0);
__decorate([
    ManyToOne(() => Partner, (partner) => partner.vehicles),
    JoinColumn({ name: 'partner_id' }),
    __metadata("design:type", Partner)
], Vehicle.prototype, "partner", void 0);
__decorate([
    OneToMany(() => ConsolidationDecision, (decision) => decision.vehicle),
    __metadata("design:type", Array)
], Vehicle.prototype, "consolidationDecisions", void 0);
Vehicle = __decorate([
    Entity('vehicles')
], Vehicle);
export { Vehicle };
//# sourceMappingURL=Vehicle.js.map