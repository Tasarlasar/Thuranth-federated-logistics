import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  OneToOne,
  OneToMany,
} from 'typeorm';
import { User as IUser, UserRole, Permission } from '@thuranth/shared-types';
import { Partner } from './Partner';
import { Driver } from './Driver';
import { ConsolidationDecision } from './ConsolidationDecision';

@Entity('users')
export class User implements IUser {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255, unique: true })
  email: string;

  @Column({ type: 'varchar', length: 255, name: 'password_hash' })
  passwordHash: string;

  @Column({ type: 'varchar', length: 100, name: 'first_name' })
  firstName: string;

  @Column({ type: 'varchar', length: 100, name: 'last_name' })
  lastName: string;

  @Column({
    type: 'enum',
    enum: ['DISPATCHER', 'DRIVER', 'ADMIN', 'PARTNER'],
  })
  role: UserRole;

  @Column({ type: 'uuid', nullable: true, name: 'partner_id' })
  partnerId?: string;

  @Column({ type: 'jsonb', default: '[]' })
  permissions: Permission[];

  @Column({ type: 'boolean', default: true, name: 'is_active' })
  isActive: boolean;

  @Column({ type: 'timestamp with time zone', nullable: true, name: 'last_login_at' })
  lastLoginAt?: Date;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // Relations
  @ManyToOne(() => Partner, (partner) => partner.users, { nullable: true })
  @JoinColumn({ name: 'partner_id' })
  partner?: Partner;

  @OneToOne(() => Driver, (driver) => driver.user, { cascade: true })
  driver?: Driver;

  @OneToMany(() => ConsolidationDecision, (decision) => decision.requestedByUser)
  requestedDecisions: ConsolidationDecision[];

  @OneToMany(() => ConsolidationDecision, (decision) => decision.approvedByUser)
  approvedDecisions: ConsolidationDecision[];
}