import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
} from 'typeorm';
import { Partner as IPartner, PartnerType, ContractDetails } from '@thuranth/shared-types';
import { User } from './User';
import { Vehicle } from './Vehicle';
import { TrustScoreRecord } from './TrustScoreRecord';

@Entity('partners')
export class Partner implements IPartner {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 200 })
  name: string;

  @Column({
    type: 'enum',
    enum: ['LOGISTICS_PROVIDER', 'DELIVERY_PARTNER', 'WAREHOUSE_OPERATOR'],
  })
  type: PartnerType;

  @Column({ type: 'varchar', length: 255, name: 'contact_email' })
  contactEmail: string;

  @Column({ type: 'varchar', length: 20, name: 'contact_phone' })
  contactPhone: string;

  @Column({ type: 'text' })
  address: string;

  @Column({ type: 'decimal', precision: 5, scale: 2, default: 50.00, name: 'trust_score' })
  trustScore: number;

  @Column({ type: 'boolean', default: true, name: 'is_active' })
  isActive: boolean;

  @Column({ type: 'jsonb', name: 'contract_details' })
  contractDetails: ContractDetails;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // Relations
  @OneToMany(() => User, (user) => user.partner)
  users: User[];

  @OneToMany(() => Vehicle, (vehicle) => vehicle.partner)
  vehicles: Vehicle[];

  @OneToMany(() => TrustScoreRecord, (trustScore) => trustScore.partner)
  trustScoreRecords: TrustScoreRecord[];
}