import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import {
  PerformanceEvidence as IPerformanceEvidence,
  EvidenceType,
} from '@thuranth/shared-types';
import { TrustScoreRecord } from './TrustScoreRecord';
import { Partner } from './Partner';

@Entity('performance_evidence')
export class PerformanceEvidence implements IPerformanceEvidence {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid', name: 'trust_score_record_id' })
  trustScoreRecordId: string;

  @Column({ type: 'uuid', name: 'partner_id' })
  partnerId: string;

  @Column({
    type: 'enum',
    enum: [
      'ON_TIME_DELIVERY',
      'SLA_COMPLIANCE',
      'ACCEPTANCE_RATE',
      'COMPLETION_RATE',
      'CUSTOMER_FEEDBACK',
      'DAMAGE_RATE',
      'RESPONSE_TIME',
      'COMMUNICATION_QUALITY',
    ],
  })
  type: EvidenceType;

  @Column({ type: 'decimal', precision: 5, scale: 2 })
  value: number;

  @Column({ type: 'decimal', precision: 3, scale: 2 })
  weight: number;

  @Column({ type: 'timestamp with time zone' })
  timestamp: Date;

  @Column({ type: 'text' })
  description: string;

  @Column({ type: 'varchar', length: 100 })
  source: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  // Relations
  @ManyToOne(() => TrustScoreRecord, (trustScore) => trustScore.evidence)
  @JoinColumn({ name: 'trust_score_record_id' })
  trustScoreRecord: TrustScoreRecord;

  @ManyToOne(() => Partner)
  @JoinColumn({ name: 'partner_id' })
  partner: Partner;
}