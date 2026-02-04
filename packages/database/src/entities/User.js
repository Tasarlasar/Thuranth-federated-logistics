var _a;
import { __decorate, __metadata } from "tslib";
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn, OneToOne, OneToMany, } from 'typeorm';
import { UserRole } from '@thuranth/shared-types';
import { Partner } from './Partner';
import { Driver } from './Driver';
import { ConsolidationDecision } from './ConsolidationDecision';
let User = class User {
};
__decorate([
    PrimaryGeneratedColumn('uuid'),
    __metadata("design:type", String)
], User.prototype, "id", void 0);
__decorate([
    Column({ type: 'varchar', length: 255, unique: true }),
    __metadata("design:type", String)
], User.prototype, "email", void 0);
__decorate([
    Column({ type: 'varchar', length: 255, name: 'password_hash' }),
    __metadata("design:type", String)
], User.prototype, "passwordHash", void 0);
__decorate([
    Column({ type: 'varchar', length: 100, name: 'first_name' }),
    __metadata("design:type", String)
], User.prototype, "firstName", void 0);
__decorate([
    Column({ type: 'varchar', length: 100, name: 'last_name' }),
    __metadata("design:type", String)
], User.prototype, "lastName", void 0);
__decorate([
    Column({
        type: 'enum',
        enum: ['DISPATCHER', 'DRIVER', 'ADMIN', 'PARTNER'],
    }),
    __metadata("design:type", typeof (_a = typeof UserRole !== "undefined" && UserRole) === "function" ? _a : Object)
], User.prototype, "role", void 0);
__decorate([
    Column({ type: 'uuid', nullable: true, name: 'partner_id' }),
    __metadata("design:type", String)
], User.prototype, "partnerId", void 0);
__decorate([
    Column({ type: 'jsonb', default: '[]' }),
    __metadata("design:type", Array)
], User.prototype, "permissions", void 0);
__decorate([
    Column({ type: 'boolean', default: true, name: 'is_active' }),
    __metadata("design:type", Boolean)
], User.prototype, "isActive", void 0);
__decorate([
    Column({ type: 'timestamp with time zone', nullable: true, name: 'last_login_at' }),
    __metadata("design:type", Date)
], User.prototype, "lastLoginAt", void 0);
__decorate([
    CreateDateColumn({ name: 'created_at' }),
    __metadata("design:type", Date)
], User.prototype, "createdAt", void 0);
__decorate([
    UpdateDateColumn({ name: 'updated_at' }),
    __metadata("design:type", Date)
], User.prototype, "updatedAt", void 0);
__decorate([
    ManyToOne(() => Partner, (partner) => partner.users, { nullable: true }),
    JoinColumn({ name: 'partner_id' }),
    __metadata("design:type", Partner)
], User.prototype, "partner", void 0);
__decorate([
    OneToOne(() => Driver, (driver) => driver.user, { cascade: true }),
    __metadata("design:type", Driver)
], User.prototype, "driver", void 0);
__decorate([
    OneToMany(() => ConsolidationDecision, (decision) => decision.requestedByUser),
    __metadata("design:type", Array)
], User.prototype, "requestedDecisions", void 0);
__decorate([
    OneToMany(() => ConsolidationDecision, (decision) => decision.approvedByUser),
    __metadata("design:type", Array)
], User.prototype, "approvedDecisions", void 0);
User = __decorate([
    Entity('users')
], User);
export { User };
//# sourceMappingURL=User.js.map