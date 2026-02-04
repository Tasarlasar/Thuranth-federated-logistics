import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { ChangeStatus } from '@thuranth/shared-types';
import { ConfigurationEntity } from './configuration.entity';

@Entity('configuration_changes')
export class ConfigurationChangeEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'configuration_id' })
  configurationId: string;

  @ManyToOne(() => ConfigurationEntity)
  @JoinColumn({ name: 'configuration_id' })
  configuration: ConfigurationEntity;

  @Column({ type: 'jsonb' })
  oldValue: any;

  @Column({ type: 'jsonb' })
  newValue: any;

  @Column({ type: 'text' })
  reason: string;

  @Column({ length: 255 })
  requestedBy: string;

  @Column({ length: 255, nullable: true })
  approvedBy?: string;

  @Column({
    type: 'enum',
    enum: ['PENDING', 'APPROVED', 'REJECTED', 'APPLIED', 'ROLLED_BACK'],
    default: 'PENDING',
  })
  status: ChangeStatus;

  @CreateDateColumn()
  requestedAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  approvedAt?: Date;

  @Column({ type: 'timestamp', nullable: true })
  appliedAt?: Date;
}