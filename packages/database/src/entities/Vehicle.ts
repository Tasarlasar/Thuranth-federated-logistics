import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  OneToMany,
} from 'typeorm';
import {
  Vehicle as IVehicle,
  VehicleType,
  VehicleStatus,
  GeoLocation,
  RouteInfo,
} from '@thuranth/shared-types';
import { Driver } from './Driver';
import { Partner } from './Partner';
import { ConsolidationDecision } from './ConsolidationDecision';

@Entity('vehicles')
export class Vehicle implements IVehicle {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid', name: 'driver_id' })
  driverId: string;

  @Column({ type: 'uuid', name: 'partner_id' })
  partnerId: string;

  @Column({
    type: 'enum',
    enum: ['2W', '4W'],
  })
  type: VehicleType;

  @Column({ type: 'varchar', length: 20, unique: true, name: 'license_plate' })
  licensePlate: string;

  @Column({ type: 'decimal', precision: 8, scale: 2, name: 'max_weight' })
  maxWeight: number;

  @Column({ type: 'decimal', precision: 12, scale: 2, name: 'max_volume' })
  maxVolume: number;

  @Column({ type: 'decimal', precision: 8, scale: 2, default: 0, name: 'current_weight' })
  currentWeight: number;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0, name: 'current_volume' })
  currentVolume: number;

  @Column({ type: 'jsonb', name: 'current_location' })
  currentLocation: GeoLocation;

  @Column({
    type: 'enum',
    enum: ['IDLE', 'ACTIVE', 'MAINTENANCE', 'OFFLINE'],
    default: 'IDLE',
  })
  status: VehicleStatus;

  @Column({ type: 'jsonb', nullable: true, name: 'current_route' })
  currentRoute: RouteInfo;

  @Column({ type: 'uuid', array: true, default: '{}', name: 'assigned_parcels' })
  assignedParcels: string[];

  @Column({ type: 'decimal', precision: 5, scale: 2, default: 50.00, name: 'trust_score' })
  trustScore: number;

  @Column({ type: 'timestamp with time zone', default: () => 'NOW()', name: 'last_location_update' })
  lastLocationUpdate: Date;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // Computed capacity property
  get capacity() {
    return {
      maxWeight: this.maxWeight,
      maxVolume: this.maxVolume,
      currentWeight: this.currentWeight,
      currentVolume: this.currentVolume,
    };
  }

  // Relations
  @ManyToOne(() => Driver, (driver) => driver.vehicles)
  @JoinColumn({ name: 'driver_id' })
  driver: Driver;

  @ManyToOne(() => Partner, (partner) => partner.vehicles)
  @JoinColumn({ name: 'partner_id' })
  partner: Partner;

  @OneToMany(() => ConsolidationDecision, (decision) => decision.vehicle)
  consolidationDecisions: ConsolidationDecision[];
}