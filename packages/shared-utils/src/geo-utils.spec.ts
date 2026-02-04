import * as fc from 'fast-check';
import {
  calculateDistance,
  isWithinRadius,
  calculateBearing,
  isValidCoordinates,
} from './geo-utils';
import { geoLocationArb } from './test-generators';

describe('Geo Utils', () => {
  describe('calculateDistance', () => {
    it('should return 0 for identical points', () => {
      fc.assert(
        fc.property(geoLocationArb, (location) => {
          const distance = calculateDistance(location, location);
          expect(distance).toBeCloseTo(0, 5);
        })
      );
    });

    it('should return positive distance for different points', () => {
      const point1 = { latitude: 0, longitude: 0 };
      const point2 = { latitude: 1, longitude: 1 };

      const distance = calculateDistance(point1, point2);
      expect(distance).toBeGreaterThan(0);
    });

    it('should be symmetric', () => {
      fc.assert(
        fc.property(geoLocationArb, geoLocationArb, (point1, point2) => {
          // Skip test if coordinates are invalid
          if (!isValidCoordinates(point1) || !isValidCoordinates(point2)) {
            return;
          }
          const distance1 = calculateDistance(point1, point2);
          const distance2 = calculateDistance(point2, point1);
          expect(distance1).toBeCloseTo(distance2, 5);
        })
      );
    });
  });

  describe('isWithinRadius', () => {
    it('should return true for points within radius', () => {
      const center = { latitude: 0, longitude: 0 };
      const nearbyPoint = { latitude: 0.001, longitude: 0.001 };

      expect(isWithinRadius(nearbyPoint, center, 1)).toBe(true);
    });

    it('should return false for points outside radius', () => {
      const center = { latitude: 0, longitude: 0 };
      const farPoint = { latitude: 1, longitude: 1 };

      expect(isWithinRadius(farPoint, center, 1)).toBe(false);
    });
  });

  describe('calculateBearing', () => {
    it('should return bearing between 0 and 360', () => {
      fc.assert(
        fc.property(geoLocationArb, geoLocationArb, (point1, point2) => {
          // Skip test if coordinates are invalid
          if (!isValidCoordinates(point1) || !isValidCoordinates(point2)) {
            return;
          }
          const bearing = calculateBearing(point1, point2);
          expect(bearing).toBeGreaterThanOrEqual(0);
          expect(bearing).toBeLessThan(360);
        })
      );
    });
  });

  describe('isValidCoordinates', () => {
    it('should validate correct coordinates', () => {
      fc.assert(
        fc.property(geoLocationArb, (location) => {
          // The generator should only produce valid coordinates now
          expect(isValidCoordinates(location)).toBe(true);
        })
      );
    });

    it('should reject invalid coordinates', () => {
      const invalidCoords = [
        { latitude: 91, longitude: 0 },
        { latitude: -91, longitude: 0 },
        { latitude: 0, longitude: 181 },
        { latitude: 0, longitude: -181 },
      ];

      invalidCoords.forEach((coord) => {
        expect(isValidCoordinates(coord)).toBe(false);
      });
    });
  });
});
