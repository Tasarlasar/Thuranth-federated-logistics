import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn, Index } from 'typeorm';
import { ViolationType, ViolationSeverity } from '@thuranth/shared-types';
import { AuditLog } from './AuditLog';

@Entity('compliance_violations')
@Index(['type', 'severity'])
@Index(['detectedAt'])
@Index(['resolvedAt'])
export class ComplianceViolation {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({
    type: 'enum',
    enum: [
      'UNAUTHORIZED_ACCESS',
      'DATA_MODIFICATION',
      'SLA_VIOLATION',
      'POLICY_BREACH',
      'SECURITY_INCIDENT'
    ]
  })
  type: ViolationType;

  @Column({
    type: 'enum',
    enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']
  })
  severity: ViolationSeverity;

  @Column({ type: 'text' })
  description: string;

  @Column({ name: 'audit_log_id' })
  auditLogId: string;

  @ManyToOne(() => AuditLog)
  @JoinColumn({ name: 'audit_log_id' })
  auditLog: AuditLog;

  @CreateDateColumn({ name: 'detected_at' })
  detectedAt: Date;

  @Column({ name: 'resolved_at', nullable: true })
  resolvedAt?: Date;

  @Column({ type: 'text', nullable: true })
  resolution?: string;

  @Column({ name: 'assigned_to', nullable: true })
  assignedTo?: string;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}