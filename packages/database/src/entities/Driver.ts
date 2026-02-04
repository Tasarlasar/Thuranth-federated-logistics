import {
  Entity,
  PrimaryColumn,
  Column,
  OneToOne,
  JoinColumn,
  OneToMany,
  ManyToOne,
} from 'typeorm';
import { Driver as IDriver } from '@thuranth/shared-types';
import { User } from './User';
import { Vehicle } from './Vehicle';

@Entity('drivers')
export class Driver implements Omit<IDriver, 'email' | 'firstName' | 'lastName' | 'role' | 'partnerId' | 'permissions' | 'isActive' | 'lastLoginAt' | 'createdAt' | 'updatedAt'> {
  @PrimaryColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 50, unique: true, name: 'license_number' })
  licenseNumber: string;

  @Column({ type: 'varchar', length: 20, name: 'phone_number' })
  phoneNumber: string;

  @Column({ type: 'uuid', array: true, default: '{}', name: 'vehicle_ids' })
  vehicleIds: string[];

  @Column({ type: 'uuid', nullable: true, name: 'current_vehicle_id' })
  currentVehicleId?: string;

  @Column({ type: 'decimal', precision: 5, scale: 2, default: 50.00, name: 'trust_score' })
  trustScore: number;

  @Column({ type: 'boolean', default: false, name: 'is_on_duty' })
  isOnDuty: boolean;

  // Relations
  @OneToOne(() => User, (user) => user.driver)
  @JoinColumn({ name: 'id' })
  user: User;

  @OneToMany(() => Vehicle, (vehicle) => vehicle.driver)
  vehicles: Vehicle[];

  @ManyToOne(() => Vehicle, { nullable: true })
  @JoinColumn({ name: 'current_vehicle_id' })
  currentVehicle?: Vehicle;
}