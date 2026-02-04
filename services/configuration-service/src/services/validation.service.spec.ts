import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { ValidationService } from './validation.service';

describe('ValidationService', () => {
  let service: ValidationService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [ValidationService],
    }).compile();

    service = module.get<ValidationService>(ValidationService);
  });

  describe('validateConfiguration', () => {
    it('should validate a valid configuration', async () => {
      const validConfig = {
        category: 'DECISION_ENGINE' as const,
        key: 'MAX_ROUTE_DEVIATION_KM',
        value: 10,
        dataType: 'NUMBER' as const,
        description: 'Maximum route deviation in kilometers',
        validation: [],
        requiresApproval: false,
      };

      await expect(service.validateConfiguration(validConfig)).resolves.not.toThrow();
    });

    it('should throw BadRequestException for missing required fields', async () => {
      const invalidConfig = {
        category: 'DECISION_ENGINE' as const,
        // missing key
        value: 10,
        dataType: 'NUMBER' as const,
        description: 'Test configuration',
      };

      await expect(service.validateConfiguration(invalidConfig)).rejects.toThrow(BadRequestException);
    });

    it('should validate data type consistency for numbers', async () => {
      const invalidConfig = {
        category: 'DECISION_ENGINE' as const,
        key: 'TEST_NUMBER',
        value: 'not_a_number',
        dataType: 'NUMBER' as const,
        description: 'Test configuration',
        validation: [],
      };

      await expect(service.validateConfiguration(invalidConfig)).rejects.toThrow(
        'Value must be a valid number'
      );
    });

    it('should validate data type consistency for strings', async () => {
      const invalidConfig = {
        category: 'SYSTEM' as const,
        key: 'TEST_STRING',
        value: 123,
        dataType: 'STRING' as const,
        description: 'Test configuration',
        validation: [],
      };

      await expect(service.validateConfiguration(invalidConfig)).rejects.toThrow(
        'Value must be a string'
      );
    });

    it('should validate data type consistency for booleans', async () => {
      const invalidConfig = {
        category: 'SYSTEM' as const,
        key: 'TEST_BOOLEAN',
        value: 'true',
        dataType: 'BOOLEAN' as const,
        description: 'Test configuration',
        validation: [],
      };

      await expect(service.validateConfiguration(invalidConfig)).rejects.toThrow(
        'Value must be a boolean'
      );
    });

    it('should validate data type consistency for JSON objects', async () => {
      const invalidConfig = {
        category: 'TRUST_SCORE' as const,
        key: 'TEST_JSON',
        value: 'not_an_object',
        dataType: 'JSON' as const,
        description: 'Test configuration',
        validation: [],
      };

      await expect(service.validateConfiguration(invalidConfig)).rejects.toThrow(
        'Value must be a valid JSON object'
      );
    });

    it('should validate data type consistency for arrays', async () => {
      const invalidConfig = {
        category: 'SYSTEM' as const,
        key: 'TEST_ARRAY',
        value: 'not_an_array',
        dataType: 'ARRAY' as const,
        description: 'Test configuration',
        validation: [],
      };

      await expect(service.validateConfiguration(invalidConfig)).rejects.toThrow(
        'Value must be an array'
      );
    });

    it('should apply validation rules correctly', async () => {
      const configWithRules = {
        category: 'DECISION_ENGINE' as const,
        key: 'TEST_CONFIG',
        value: 5,
        dataType: 'NUMBER' as const,
        description: 'Test configuration',
        validation: [
          {
            type: 'MIN_VALUE' as const,
            value: 10,
            message: 'Value must be at least 10',
          },
        ],
      };

      await expect(service.validateConfiguration(configWithRules)).rejects.toThrow(
        'Value must be at least 10'
      );
    });

    it('should validate decision engine business rules', async () => {
      const invalidDecisionConfig = {
        category: 'DECISION_ENGINE' as const,
        key: 'MAX_ROUTE_DEVIATION_KM',
        value: 100, // Too high
        dataType: 'NUMBER' as const,
        description: 'Maximum route deviation',
        validation: [],
      };

      await expect(service.validateConfiguration(invalidDecisionConfig)).rejects.toThrow(
        'Max route deviation must be between 0 and 50 km'
      );
    });

    it('should validate trust score weights', async () => {
      const invalidTrustConfig = {
        category: 'TRUST_SCORE' as const,
        key: 'TRUST_SCORE_WEIGHTS',
        value: {
          delivery_performance: 0.5,
          reliability: 0.3,
          quality: 0.3, // Sum > 1
          responsiveness: 0.1,
        },
        dataType: 'JSON' as const,
        description: 'Trust score weights',
        validation: [],
      };

      await expect(service.validateConfiguration(invalidTrustConfig)).rejects.toThrow(
        'Trust score weights must be a valid object with weights summing to 1'
      );
    });
  });
});