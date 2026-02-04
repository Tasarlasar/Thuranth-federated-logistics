import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, Index } from 'typeorm';
import { ConfigurationCategory, ConfigurationDataType, ValidationRule } from '@thuranth/shared-types';

@Entity('configurations')
@Index(['category', 'key'], { unique: true })
export class ConfigurationEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({
    type: 'enum',
    enum: ['DECISION_ENGINE', 'TRUST_SCORE', 'VEHICLE_CONSTRAINTS', 'SLA_MANAGEMENT', 'NOTIFICATION', 'BLOCKCHAIN', 'SYSTEM'],
  })
  category: ConfigurationCategory;

  @Column({ length: 255 })
  key: string;

  @Column({ type: 'jsonb' })
  value: any;

  @Column({
    type: 'enum',
    enum: ['STRING', 'NUMBER', 'BOOLEAN', 'JSON', 'ARRAY'],
  })
  dataType: ConfigurationDataType;

  @Column({ type: 'text' })
  description: string;

  @Column({ type: 'jsonb', default: [] })
  validation: ValidationRule[];

  @Column({ default: true })
  isActive: boolean;

  @Column({ default: false })
  requiresApproval: boolean;

  @Column({ default: 1 })
  version: number;

  @Column({ length: 255 })
  createdBy: string;

  @Column({ length: 255, nullable: true })
  approvedBy?: string;

  @CreateDateColumn()
  createdAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  approvedAt?: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}