import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import {
  ConsolidationDecisionRecord as IConsolidationDecisionRecord,
  DecisionType,
  ConstraintAnalysis,
  CostSavings,
  RiskProfile,
} from '@thuranth/shared-types';
import { Parcel } from './Parcel';
import { Vehicle } from './Vehicle';
import { User } from './User';

@Entity('consolidation_decisions')
export class ConsolidationDecision implements IConsolidationDecisionRecord {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid', name: 'request_id' })
  requestId: string;

  @Column({ type: 'uuid', name: 'parcel_id' })
  parcelId: string;

  @Column({ type: 'uuid', nullable: true, name: 'vehicle_id' })
  vehicleId: string | null;

  @Column({ type: 'uuid', name: 'requested_by' })
  requestedBy: string;

  @Column({ type: 'uuid', nullable: true, name: 'approved_by' })
  approvedBy: string | null;

  @Column({
    type: 'enum',
    enum: ['APPROVE', 'REJECT', 'PENDING'],
  })
  decision: DecisionType;

  @Column({ type: 'jsonb', name: 'constraint_analysis' })
  constraintAnalysis: ConstraintAnalysis;

  @Column({ type: 'decimal', precision: 5, scale: 2, name: 'confidence_score' })
  confidenceScore: number;

  @Column({ type: 'jsonb', nullable: true, name: 'estimated_savings' })
  estimatedSavings?: CostSavings;

  @Column({ type: 'jsonb', name: 'risk_assessment' })
  riskAssessment: RiskProfile;

  @Column({ type: 'text', nullable: true, name: 'override_reason' })
  overrideReason: string | null;

  @Column({ type: 'boolean', default: false, name: 'shadow_mode' })
  shadowMode: boolean;

  @Column({ type: 'timestamp with time zone', nullable: true, name: 'executed_at' })
  executedAt: Date | null;

  @Column({ type: 'timestamp with time zone', nullable: true, name: 'approved_at' })
  approvedAt?: Date;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  // Relations
  @ManyToOne(() => Parcel, (parcel) => parcel.consolidationDecisions)
  @JoinColumn({ name: 'parcel_id' })
  parcel: Parcel;

  @ManyToOne(() => Vehicle, (vehicle) => vehicle.consolidationDecisions, { nullable: true })
  @JoinColumn({ name: 'vehicle_id' })
  vehicle: Vehicle | null;

  @ManyToOne(() => User, (user) => user.requestedDecisions)
  @JoinColumn({ name: 'requested_by' })
  requestedByUser: User;

  @ManyToOne(() => User, (user) => user.approvedDecisions, { nullable: true })
  @JoinColumn({ name: 'approved_by' })
  approvedByUser: User | null;
}