import { GeoLocation } from '@thuranth/shared-types';

/**
 * Calculate distance between two geographic points using Haversine formula
 * @param point1 First geographic point
 * @param point2 Second geographic point
 * @returns Distance in kilometers
 */
export function calculateDistance(
  point1: GeoLocation,
  point2: GeoLocation
): number {
  const R = 6371; // Earth's radius in kilometers
  const dLat = toRadians(point2.latitude - point1.latitude);
  const dLon = toRadians(point2.longitude - point1.longitude);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(point1.latitude)) *
      Math.cos(toRadians(point2.latitude)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Convert degrees to radians
 */
function toRadians(degrees: number): number {
  return degrees * (Math.PI / 180);
}

/**
 * Check if a point is within a circular region
 * @param point Point to check
 * @param center Center of the region
 * @param radiusKm Radius in kilometers
 */
export function isWithinRadius(
  point: GeoLocation,
  center: GeoLocation,
  radiusKm: number
): boolean {
  return calculateDistance(point, center) <= radiusKm;
}

/**
 * Calculate bearing between two points
 * @param point1 Starting point
 * @param point2 Ending point
 * @returns Bearing in degrees (0-360)
 */
export function calculateBearing(
  point1: GeoLocation,
  point2: GeoLocation
): number {
  const dLon = toRadians(point2.longitude - point1.longitude);
  const lat1 = toRadians(point1.latitude);
  const lat2 = toRadians(point2.latitude);

  const y = Math.sin(dLon) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);

  let bearing = Math.atan2(y, x);
  bearing = (bearing * 180) / Math.PI;
  bearing = (bearing + 360) % 360;

  return bearing;
}

/**
 * Validate geographic coordinates
 */
export function isValidCoordinates(location: GeoLocation): boolean {
  return (
    !isNaN(location.latitude) &&
    !isNaN(location.longitude) &&
    location.latitude >= -90 &&
    location.latitude <= 90 &&
    location.longitude >= -180 &&
    location.longitude <= 180
  );
}
