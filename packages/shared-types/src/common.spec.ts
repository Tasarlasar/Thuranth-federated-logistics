import {
  ParcelPriority,
  ParcelStatus,
  VehicleType,
  VehicleStatus,
  DecisionType,
  UserRole,
} from './common';

describe('Common Types', () => {
  describe('Type definitions', () => {
    it('should have correct ParcelPriority values', () => {
      const priorities: ParcelPriority[] = [
        'LOW',
        'MEDIUM',
        'HIGH',
        'CRITICAL',
      ];
      expect(priorities).toHaveLength(4);
      expect(priorities).toContain('LOW');
      expect(priorities).toContain('CRITICAL');
    });

    it('should have correct ParcelStatus values', () => {
      const statuses: ParcelStatus[] = [
        'PENDING',
        'ASSIGNED',
        'IN_TRANSIT',
        'DELIVERED',
        'FAILED',
      ];
      expect(statuses).toHaveLength(5);
      expect(statuses).toContain('PENDING');
      expect(statuses).toContain('DELIVERED');
    });

    it('should have correct VehicleType values', () => {
      const types: VehicleType[] = ['2W', '4W'];
      expect(types).toHaveLength(2);
      expect(types).toContain('2W');
      expect(types).toContain('4W');
    });

    it('should have correct VehicleStatus values', () => {
      const statuses: VehicleStatus[] = [
        'IDLE',
        'ACTIVE',
        'MAINTENANCE',
        'OFFLINE',
      ];
      expect(statuses).toHaveLength(4);
      expect(statuses).toContain('ACTIVE');
      expect(statuses).toContain('OFFLINE');
    });

    it('should have correct DecisionType values', () => {
      const decisions: DecisionType[] = ['APPROVE', 'REJECT', 'PENDING'];
      expect(decisions).toHaveLength(3);
      expect(decisions).toContain('APPROVE');
      expect(decisions).toContain('REJECT');
    });

    it('should have correct UserRole values', () => {
      const roles: UserRole[] = ['DISPATCHER', 'DRIVER', 'ADMIN', 'PARTNER'];
      expect(roles).toHaveLength(4);
      expect(roles).toContain('DISPATCHER');
      expect(roles).toContain('ADMIN');
    });
  });
});
