import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';
import { ConfigurationCategory } from '@thuranth/shared-types';

@Entity('configuration_templates')
export class ConfigurationTemplateEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 255 })
  name: string;

  @Column({ type: 'text' })
  description: string;

  @Column({
    type: 'enum',
    enum: ['DECISION_ENGINE', 'TRUST_SCORE', 'VEHICLE_CONSTRAINTS', 'SLA_MANAGEMENT', 'NOTIFICATION', 'BLOCKCHAIN', 'SYSTEM'],
  })
  category: ConfigurationCategory;

  @Column({ type: 'jsonb' })
  configurations: any[];

  @Column({ default: false })
  isDefault: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}