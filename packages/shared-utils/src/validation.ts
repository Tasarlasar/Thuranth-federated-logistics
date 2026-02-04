import { ValidationRule, ValidationType } from '@thuranth/shared-types';

export class ValidationError extends Error {
  constructor(
    public field: string,
    message: string
  ) {
    super(`Validation error for ${field}: ${message}`);
    this.name = 'ValidationError';
  }
}

export function validateValue(value: any, rules: ValidationRule[]): void {
  for (const rule of rules) {
    switch (rule.type) {
      case 'REQUIRED':
        if (value === null || value === undefined || value === '') {
          throw new ValidationError('field', rule.message);
        }
        break;

      case 'MIN_VALUE':
        if (typeof value === 'number' && value < rule.value) {
          throw new ValidationError('field', rule.message);
        }
        break;

      case 'MAX_VALUE':
        if (typeof value === 'number' && value > rule.value) {
          throw new ValidationError('field', rule.message);
        }
        break;

      case 'MIN_LENGTH':
        if (typeof value === 'string' && value.length < rule.value) {
          throw new ValidationError('field', rule.message);
        }
        break;

      case 'MAX_LENGTH':
        if (typeof value === 'string' && value.length > rule.value) {
          throw new ValidationError('field', rule.message);
        }
        break;

      case 'PATTERN':
        if (typeof value === 'string' && !new RegExp(rule.value).test(value)) {
          throw new ValidationError('field', rule.message);
        }
        break;

      case 'ENUM':
        if (!Array.isArray(rule.value) || !rule.value.includes(value)) {
          throw new ValidationError('field', rule.message);
        }
        break;
    }
  }
}

export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

export function isValidPhoneNumber(phone: string): boolean {
  const phoneRegex = /^\+?[\d\s\-\(\)]{10,}$/;
  return phoneRegex.test(phone);
}

export function sanitizeString(input: string): string {
  return input.trim().replace(/[<>]/g, '');
}
