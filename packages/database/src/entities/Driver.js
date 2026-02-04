import { __decorate, __metadata } from "tslib";
import { Entity, PrimaryColumn, Column, OneToOne, JoinColumn, OneToMany, ManyToOne, } from 'typeorm';
import { User } from './User';
import { Vehicle } from './Vehicle';
let Driver = class Driver {
};
__decorate([
    PrimaryColumn('uuid'),
    __metadata("design:type", String)
], Driver.prototype, "id", void 0);
__decorate([
    Column({ type: 'varchar', length: 50, unique: true, name: 'license_number' }),
    __metadata("design:type", String)
], Driver.prototype, "licenseNumber", void 0);
__decorate([
    Column({ type: 'varchar', length: 20, name: 'phone_number' }),
    __metadata("design:type", String)
], Driver.prototype, "phoneNumber", void 0);
__decorate([
    Column({ type: 'uuid', array: true, default: '{}', name: 'vehicle_ids' }),
    __metadata("design:type", Array)
], Driver.prototype, "vehicleIds", void 0);
__decorate([
    Column({ type: 'uuid', nullable: true, name: 'current_vehicle_id' }),
    __metadata("design:type", String)
], Driver.prototype, "currentVehicleId", void 0);
__decorate([
    Column({ type: 'decimal', precision: 5, scale: 2, default: 50.00, name: 'trust_score' }),
    __metadata("design:type", Number)
], Driver.prototype, "trustScore", void 0);
__decorate([
    Column({ type: 'boolean', default: false, name: 'is_on_duty' }),
    __metadata("design:type", Boolean)
], Driver.prototype, "isOnDuty", void 0);
__decorate([
    OneToOne(() => User, (user) => user.driver),
    JoinColumn({ name: 'id' }),
    __metadata("design:type", User)
], Driver.prototype, "user", void 0);
__decorate([
    OneToMany(() => Vehicle, (vehicle) => vehicle.driver),
    __metadata("design:type", Array)
], Driver.prototype, "vehicles", void 0);
__decorate([
    ManyToOne(() => Vehicle, { nullable: true }),
    JoinColumn({ name: 'current_vehicle_id' }),
    __metadata("design:type", Vehicle)
], Driver.prototype, "currentVehicle", void 0);
Driver = __decorate([
    Entity('drivers')
], Driver);
export { Driver };
//# sourceMappingURL=Driver.js.map