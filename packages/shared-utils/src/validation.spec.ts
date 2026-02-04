import * as fc from 'fast-check';
import {
  validateValue,
  ValidationError,
  isValidEmail,
  isValidPhoneNumber,
} from './validation';
import { ValidationRule } from '@thuranth/shared-types';

describe('Validation Utils', () => {
  describe('validateValue', () => {
    it('should pass validation for valid values', () => {
      const rules: ValidationRule[] = [
        { type: 'REQUIRED', value: true, message: 'Field is required' },
        { type: 'MIN_VALUE', value: 0, message: 'Value must be positive' },
        {
          type: 'MAX_VALUE',
          value: 100,
          message: 'Value must be less than 100',
        },
      ];

      expect(() => validateValue(50, rules)).not.toThrow();
    });

    it('should throw ValidationError for invalid values', () => {
      const rules: ValidationRule[] = [
        { type: 'REQUIRED', value: true, message: 'Field is required' },
      ];

      expect(() => validateValue(null, rules)).toThrow(ValidationError);
      expect(() => validateValue(undefined, rules)).toThrow(ValidationError);
      expect(() => validateValue('', rules)).toThrow(ValidationError);
    });

    it('should validate string length constraints', () => {
      const rules: ValidationRule[] = [
        { type: 'MIN_LENGTH', value: 3, message: 'Too short' },
        { type: 'MAX_LENGTH', value: 10, message: 'Too long' },
      ];

      expect(() => validateValue('hello', rules)).not.toThrow();
      expect(() => validateValue('hi', rules)).toThrow(ValidationError);
      expect(() => validateValue('this is too long', rules)).toThrow(
        ValidationError
      );
    });
  });

  describe('isValidEmail', () => {
    it('should validate correct email formats', () => {
      fc.assert(
        fc.property(fc.emailAddress(), (email) => {
          expect(isValidEmail(email)).toBe(true);
        })
      );
    });

    it('should reject invalid email formats', () => {
      const invalidEmails = ['invalid', '@domain.com', 'user@', 'user@domain'];
      invalidEmails.forEach((email) => {
        expect(isValidEmail(email)).toBe(false);
      });
    });
  });

  describe('isValidPhoneNumber', () => {
    it('should validate phone number formats', () => {
      const validPhones = ['+1234567890', '1234567890', '+91 98765 43210'];
      validPhones.forEach((phone) => {
        expect(isValidPhoneNumber(phone)).toBe(true);
      });
    });

    it('should reject invalid phone formats', () => {
      const invalidPhones = ['123', 'abc123', ''];
      invalidPhones.forEach((phone) => {
        expect(isValidPhoneNumber(phone)).toBe(false);
      });
    });
  });
});
