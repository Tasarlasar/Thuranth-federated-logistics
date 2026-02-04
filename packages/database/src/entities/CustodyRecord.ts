import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import {
  CustodyRecord as ICustodyRecord,
  CustodyTransferType,
  GeoLocation,
} from '@thuranth/shared-types';
import { Parcel } from './Parcel';

@Entity('custody_records')
export class CustodyRecord implements ICustodyRecord {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid', name: 'parcel_id' })
  parcelId: string;

  @Column({ type: 'varchar', length: 255, name: 'from_entity' })
  fromEntity: string;

  @Column({ type: 'varchar', length: 255, name: 'to_entity' })
  toEntity: string;

  @Column({
    type: 'enum',
    enum: ['PICKUP', 'DELIVERY', 'CONSOLIDATION', 'RETURN'],
    name: 'transfer_type',
  })
  transferType: CustodyTransferType;

  @Column({ type: 'jsonb' })
  location: GeoLocation;

  @Column({ type: 'timestamp with time zone', default: () => 'NOW()' })
  timestamp: Date;

  @Column({ type: 'text', nullable: true })
  signature?: string;

  @Column({ type: 'text', nullable: true })
  photo?: string;

  @Column({ type: 'text', nullable: true })
  notes?: string;

  @Column({ type: 'varchar', length: 255, nullable: true, name: 'blockchain_tx_id' })
  blockchainTxId?: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  // Relations
  @ManyToOne(() => Parcel, (parcel) => parcel.custodyHistory)
  @JoinColumn({ name: 'parcel_id' })
  parcel: Parcel;
}