import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
} from 'typeorm';
import {
  Parcel as IParcel,
  Address,
  Dimensions,
  ParcelPriority,
  ParcelStatus,
} from '@thuranth/shared-types';
import { CustodyRecord } from './CustodyRecord';
import { ConsolidationDecision } from './ConsolidationDecision';

@Entity('parcels')
export class Parcel implements IParcel {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 50, unique: true, name: 'tracking_number' })
  trackingNumber: string;

  @Column({ type: 'uuid', name: 'sender_id' })
  senderId: string;

  @Column({ type: 'uuid', name: 'recipient_id' })
  recipientId: string;

  @Column({ type: 'jsonb', name: 'pickup_location' })
  pickupLocation: Address;

  @Column({ type: 'jsonb', name: 'delivery_location' })
  deliveryLocation: Address;

  @Column({ type: 'jsonb' })
  dimensions: Dimensions;

  @Column({ type: 'decimal', precision: 8, scale: 2 })
  weight: number;

  @Column({ type: 'timestamp with time zone', name: 'sla_deadline' })
  slaDeadline: Date;

  @Column({
    type: 'enum',
    enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'],
  })
  priority: ParcelPriority;

  @Column({
    type: 'enum',
    enum: ['PENDING', 'ASSIGNED', 'IN_TRANSIT', 'DELIVERED', 'FAILED'],
    default: 'PENDING',
  })
  status: ParcelStatus;

  @Column({ type: 'text', nullable: true, name: 'special_instructions' })
  specialInstructions?: string;

  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true })
  value?: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // Relations
  @OneToMany(() => CustodyRecord, (custodyRecord) => custodyRecord.parcel, { cascade: true })
  custodyHistory: CustodyRecord[];

  @OneToMany(() => ConsolidationDecision, (decision) => decision.parcel)
  consolidationDecisions: ConsolidationDecision[];
}