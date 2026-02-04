import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, Index } from 'typeorm';
import { AuditAction, AuditDetails } from '@thuranth/shared-types';

@Entity('audit_logs')
@Index(['userId', 'timestamp'])
@Index(['action', 'timestamp'])
@Index(['resource', 'resourceId'])
@Index(['timestamp'])
export class AuditLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id' })
  @Index()
  userId: string;

  @Column({
    type: 'enum',
    enum: [
      'CREATE',
      'READ',
      'UPDATE',
      'DELETE',
      'APPROVE',
      'REJECT',
      'OVERRIDE',
      'LOGIN',
      'LOGOUT',
      'CONFIGURATION_CHANGE'
    ]
  })
  action: AuditAction;

  @Column()
  resource: string;

  @Column({ name: 'resource_id' })
  resourceId: string;

  @Column({ type: 'jsonb' })
  details: AuditDetails;

  @Column({ name: 'ip_address' })
  ipAddress: string;

  @Column({ name: 'user_agent', type: 'text' })
  userAgent: string;

  @CreateDateColumn({ name: 'timestamp' })
  timestamp: Date;

  @Column({ name: 'session_id', nullable: true })
  sessionId?: string;

  @Column({ name: 'correlation_id', nullable: true })
  correlationId?: string;

  @Column({ name: 'request_id', nullable: true })
  requestId?: string;
}