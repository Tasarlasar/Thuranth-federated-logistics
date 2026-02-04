/**
 * Add minutes to a date
 */
export function addMinutes(date: Date, minutes: number): Date {
  return new Date(date.getTime() + minutes * 60000);
}

/**
 * Add hours to a date
 */
export function addHours(date: Date, hours: number): Date {
  return addMinutes(date, hours * 60);
}

/**
 * Add days to a date
 */
export function addDays(date: Date, days: number): Date {
  return addHours(date, days * 24);
}

/**
 * Calculate difference in minutes between two dates
 */
export function diffInMinutes(date1: Date, date2: Date): number {
  return Math.abs(date2.getTime() - date1.getTime()) / 60000;
}

/**
 * Calculate difference in hours between two dates
 */
export function diffInHours(date1: Date, date2: Date): number {
  return diffInMinutes(date1, date2) / 60;
}

/**
 * Check if a date is in the past
 */
export function isPast(date: Date): boolean {
  return date < new Date();
}

/**
 * Check if a date is in the future
 */
export function isFuture(date: Date): boolean {
  return date > new Date();
}

/**
 * Format date to ISO string with timezone
 */
export function formatDateISO(date: Date): string {
  return date.toISOString();
}

/**
 * Parse ISO date string
 */
export function parseISODate(dateString: string): Date {
  return new Date(dateString);
}

/**
 * Check if date is within business hours (9 AM - 6 PM)
 */
export function isBusinessHours(date: Date): boolean {
  const hour = date.getHours();
  return hour >= 9 && hour < 18;
}

/**
 * Get start of day
 */
export function startOfDay(date: Date): Date {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);
  return result;
}

/**
 * Get end of day
 */
export function endOfDay(date: Date): Date {
  const result = new Date(date);
  result.setHours(23, 59, 59, 999);
  return result;
}
