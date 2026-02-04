import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  OneToMany,
} from 'typeorm';
import {
  TrustScoreRecord as ITrustScoreRecord,
  TrustScoreComponents,
} from '@thuranth/shared-types';
import { Partner } from './Partner';
import { PerformanceEvidence } from './PerformanceEvidence';

@Entity('trust_score_records')
export class TrustScoreRecord implements Omit<ITrustScoreRecord, 'evidence'> {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid', name: 'partner_id' })
  partnerId: string;

  @Column({ type: 'decimal', precision: 5, scale: 2 })
  score: number;

  @Column({ type: 'jsonb' })
  components: TrustScoreComponents;

  @CreateDateColumn({ name: 'calculated_at' })
  calculatedAt: Date;

  @Column({ type: 'timestamp with time zone', name: 'valid_until' })
  validUntil: Date;

  // Relations
  @ManyToOne(() => Partner, (partner) => partner.trustScoreRecords)
  @JoinColumn({ name: 'partner_id' })
  partner: Partner;

  @OneToMany(() => PerformanceEvidence, (evidence) => evidence.trustScoreRecord, { cascade: true })
  evidence: PerformanceEvidence[];
}