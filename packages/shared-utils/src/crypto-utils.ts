import { createHash, randomBytes } from 'crypto';

/**
 * Generate a random UUID v4
 */
export function generateUUID(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * Generate a secure random string
 */
export function generateSecureToken(length: number = 32): string {
  return randomBytes(length).toString('hex');
}

/**
 * Hash a string using SHA-256
 */
export function hashString(input: string): string {
  return createHash('sha256').update(input).digest('hex');
}

/**
 * Create a hash of an object for integrity checking
 */
export function hashObject(obj: any): string {
  const jsonString = JSON.stringify(obj, Object.keys(obj).sort());
  return hashString(jsonString);
}

/**
 * Generate a tracking number
 */
export function generateTrackingNumber(prefix: string = 'TH'): string {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = randomBytes(4).toString('hex').toUpperCase();
  return `${prefix}${timestamp}${random}`;
}

/**
 * Validate tracking number format
 */
export function isValidTrackingNumber(trackingNumber: string): boolean {
  const pattern = /^[A-Z]{2}[A-Z0-9]{10,}$/;
  return pattern.test(trackingNumber);
}
