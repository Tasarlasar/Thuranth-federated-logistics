import { VehicleTypeProfileManager } from './vehicle-type-profiles';

describe('VehicleTypeProfileManager', () => {
  describe('getProfile', () => {
    it('should return two-wheeler profile with stricter constraints', () => {
      const profile = VehicleTypeProfileManager.getProfile('2W');
      
      expect(profile.maxWeightKg).toBe(25);
      expect(profile.maxVolumeCubicCm).toBe(50000);
      expect(profile.capacityBuffer).toBe(0.15);
      expect(profile.maxDeviationKm).toBe(3);
      expect(profile.maxDeviationMinutes).toBe(15);
      expect(profile.safetyMarginMinutes).toBe(30);
      expect(profile.maxSLARiskThreshold).toBe(0.2);
      expect(profile.minTrustScore).toBe(75);
      expect(profile.maxStopsPerRoute).toBe(3);
      expect(profile.averageSpeedKmh).toBe(25);
    });

    it('should return four-wheeler profile with higher flexibility', () => {
      const profile = VehicleTypeProfileManager.getProfile('4W');
      
      expect(profile.maxWeightKg).toBe(100);
      expect(profile.maxVolumeCubicCm).toBe(200000);
      expect(profile.capacityBuffer).toBe(0.1);
      expect(profile.maxDeviationKm).toBe(8);
      expect(profile.maxDeviationMinutes).toBe(30);
      expect(profile.safetyMarginMinutes).toBe(20);
      expect(profile.maxSLARiskThreshold).toBe(0.3);
      expect(profile.minTrustScore).toBe(65);
      expect(profile.maxStopsPerRoute).toBe(6);
      expect(profile.averageSpeedKmh).toBe(35);
    });

    it('should throw error for unknown vehicle type', () => {
      expect(() => {
        VehicleTypeProfileManager.getProfile('UNKNOWN' as any);
      }).toThrow('Unknown vehicle type: UNKNOWN');
    });

    it('should return a copy of the profile to prevent modification', () => {
      const profile1 = VehicleTypeProfileManager.getProfile('2W');
      const profile2 = VehicleTypeProfileManager.getProfile('2W');
      
      profile1.maxWeightKg = 999;
      expect(profile2.maxWeightKg).toBe(25);
    });
  });

  describe('getAllProfiles', () => {
    it('should return all vehicle type profiles', () => {
      const profiles = VehicleTypeProfileManager.getAllProfiles();
      
      expect(profiles).toHaveProperty('2W');
      expect(profiles).toHaveProperty('4W');
      expect(Object.keys(profiles)).toHaveLength(2);
    });

    it('should return copies of profiles to prevent modification', () => {
      const profiles = VehicleTypeProfileManager.getAllProfiles();
      profiles['2W'].maxWeightKg = 999;
      
      const freshProfile = VehicleTypeProfileManager.getProfile('2W');
      expect(freshProfile.maxWeightKg).toBe(25);
    });
  });

  describe('validateProfile', () => {
    it('should validate a correct profile', () => {
      const profile = VehicleTypeProfileManager.getProfile('2W');
      expect(VehicleTypeProfileManager.validateProfile(profile)).toBe(true);
    });

    it('should reject profile with invalid weight', () => {
      const profile = VehicleTypeProfileManager.getProfile('2W');
      profile.maxWeightKg = -1;
      expect(VehicleTypeProfileManager.validateProfile(profile)).toBe(false);
    });

    it('should reject profile with invalid capacity buffer', () => {
      const profile = VehicleTypeProfileManager.getProfile('2W');
      profile.capacityBuffer = 1.5;
      expect(VehicleTypeProfileManager.validateProfile(profile)).toBe(false);
    });

    it('should reject profile with invalid trust score', () => {
      const profile = VehicleTypeProfileManager.getProfile('2W');
      profile.minTrustScore = 150;
      expect(VehicleTypeProfileManager.validateProfile(profile)).toBe(false);
    });
  });

  describe('compareRestrictiveness', () => {
    it('should identify 2W as more restrictive than 4W', () => {
      const moreRestrictive = VehicleTypeProfileManager.compareRestrictiveness('2W', '4W');
      expect(moreRestrictive).toBe('2W');
    });

    it('should identify 4W as less restrictive than 2W', () => {
      const moreRestrictive = VehicleTypeProfileManager.compareRestrictiveness('4W', '2W');
      expect(moreRestrictive).toBe('2W');
    });
  });

  describe('getProfileComparison', () => {
    it('should return a human-readable comparison', () => {
      const comparison = VehicleTypeProfileManager.getProfileComparison();
      
      expect(comparison).toContain('Two-Wheeler (2W) - Stricter Limits');
      expect(comparison).toContain('Four-Wheeler (4W) - Higher Flexibility');
      expect(comparison).toContain('Max Weight: 25kg');
      expect(comparison).toContain('Max Weight: 100kg');
      expect(comparison).toContain('Min Trust Score: 75%');
      expect(comparison).toContain('Min Trust Score: 65%');
    });
  });

  describe('constraint differences validation', () => {
    it('should ensure 2W has stricter constraints than 4W', () => {
      const twoWheeler = VehicleTypeProfileManager.getProfile('2W');
      const fourWheeler = VehicleTypeProfileManager.getProfile('4W');
      
      // 2W should have lower limits (more restrictive)
      expect(twoWheeler.maxWeightKg).toBeLessThan(fourWheeler.maxWeightKg);
      expect(twoWheeler.maxVolumeCubicCm).toBeLessThan(fourWheeler.maxVolumeCubicCm);
      expect(twoWheeler.maxDeviationKm).toBeLessThan(fourWheeler.maxDeviationKm);
      expect(twoWheeler.maxDeviationMinutes).toBeLessThan(fourWheeler.maxDeviationMinutes);
      expect(twoWheeler.maxStopsPerRoute).toBeLessThan(fourWheeler.maxStopsPerRoute);
      expect(twoWheeler.averageSpeedKmh).toBeLessThan(fourWheeler.averageSpeedKmh);
      
      // 2W should have higher safety requirements (more restrictive)
      expect(twoWheeler.capacityBuffer).toBeGreaterThan(fourWheeler.capacityBuffer);
      expect(twoWheeler.safetyMarginMinutes).toBeGreaterThan(fourWheeler.safetyMarginMinutes);
      expect(twoWheeler.minTrustScore).toBeGreaterThan(fourWheeler.minTrustScore);
      
      // 2W should have lower risk tolerance (more restrictive)
      expect(twoWheeler.maxSLARiskThreshold).toBeLessThan(fourWheeler.maxSLARiskThreshold);
    });
  });
});