import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as fc from 'fast-check';
import { ConsistencyService } from './consistency.service';
import { ConfigurationService } from './configuration.service';
import { ConfigurationEntity } from '../entities/configuration.entity';
import { SystemConfiguration, ConfigurationCategory } from '@thuranth/shared-types';

/**
 * Feature: thuranth, Property 25: Configuration Consistency Validation
 * Validates: Requirements 10.5, 10.7
 * 
 * For any set of system configurations, the consistency validation should detect
 * cross-component violations, business rule conflicts, and dependency issues
 * while maintaining validation accuracy across all configuration categories.
 */

describe('Configuration Consistency Property-Based Tests', () => {
  let service: ConsistencyService;
  let configurationService: ConfigurationService;
  let configRepository: Repository<ConfigurationEntity>;

  const mockConfigRepository = {
    find: jest.fn(),
    findOne: jest.fn(),
  };

  const mockConfigurationService = {
    getAllConfigurations: jest.fn(),
    getConfiguration: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ConsistencyService,
        {
          provide: getRepositoryToken(ConfigurationEntity),
          useValue: mockConfigRepository,
        },
        {
          provide: ConfigurationService,
          useValue: mockConfigurationService,
        },
      ],
    }).compile();

    service = module.get<ConsistencyService>(ConsistencyService);
    configurationService = module.get<ConfigurationService>(ConfigurationService);
    configRepository = module.get<Repository<ConfigurationEntity>>(getRepositoryToken(ConfigurationEntity));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  // Generators for property-based testing
  const configurationCategoryArb = fc.constantFrom(
    'DECISION_ENGINE' as const,
    'TRUST_SCORE' as const,
    'VEHICLE_CONSTRAINTS' as const,
    'SLA_MANAGEMENT' as const,
    'NOTIFICATION' as const,
    'BLOCKCHAIN' as const,
    'SYSTEM' as const
  );

  const decisionEngineConfigArb = fc.record({
    id: fc.uuid(),
    category: fc.constant('DECISION_ENGINE' as const),
    key: fc.constantFrom('MAX_ROUTE_DEVIATION_KM', 'MIN_CONFIDENCE_SCORE', 'SLA_SAFETY_BUFFER_MINUTES'),
    value: fc.float({ min: 0, max: 100 }),
    dataType: fc.constant('NUMBER' as const),
    description: fc.string({ minLength: 10, maxLength: 100 }),
    validation: fc.constant([]),
    isActive: fc.constant(true),
    requiresApproval: fc.boolean(),
    version: fc.integer({ min: 1, max: 10 }),
    createdBy: fc.string(),
    createdAt: fc.date(),
    updatedAt: fc.date(),
  });

  const trustScoreConfigArb = fc.record({
    id: fc.uuid(),
    category: fc.constant('TRUST_SCORE' as const),
    key: fc.constantFrom('MIN_TRUST_SCORE', 'TRUST_SCORE_WEIGHTS'),
    value: fc.oneof(
      fc.float({ min: 0, max: 1 }), // For MIN_TRUST_SCORE
      fc.record({ // For TRUST_SCORE_WEIGHTS
        delivery_performance: fc.float({ min: 0, max: 1 }),
        reliability: fc.float({ min: 0, max: 1 }),
        quality: fc.float({ min: 0, max: 1 }),
        responsiveness: fc.float({ min: 0, max: 1 }),
      })
    ),
    dataType: fc.oneof(fc.constant('NUMBER' as const), fc.constant('JSON' as const)),
    description: fc.string({ minLength: 10, maxLength: 100 }),
    validation: fc.constant([]),
    isActive: fc.constant(true),
    requiresApproval: fc.boolean(),
    version: fc.integer({ min: 1, max: 10 }),
    createdBy: fc.string(),
    createdAt: fc.date(),
    updatedAt: fc.date(),
  });

  const vehicleConstraintConfigArb = fc.record({
    id: fc.uuid(),
    category: fc.constant('VEHICLE_CONSTRAINTS' as const),
    key: fc.constantFrom('MAX_WEIGHT_KG_2W', 'MAX_WEIGHT_KG_4W', 'MAX_VOLUME_M3_2W', 'MAX_VOLUME_M3_4W'),
    value: fc.float({ min: 1, max: 10000 }),
    dataType: fc.constant('NUMBER' as const),
    description: fc.string({ minLength: 10, maxLength: 100 }),
    validation: fc.constant([]),
    isActive: fc.constant(true),
    requiresApproval: fc.boolean(),
    version: fc.integer({ min: 1, max: 10 }),
    createdBy: fc.string(),
    createdAt: fc.date(),
    updatedAt: fc.date(),
  });

  const slaManagementConfigArb = fc.record({
    id: fc.uuid(),
    category: fc.constant('SLA_MANAGEMENT' as const),
    key: fc.constantFrom('DEFAULT_SLA_HOURS', 'SLA_RISK_THRESHOLD_PERCENT'),
    value: fc.float({ min: 1, max: 168 }),
    dataType: fc.constant('NUMBER' as const),
    description: fc.string({ minLength: 10, maxLength: 100 }),
    validation: fc.constant([]),
    isActive: fc.constant(true),
    requiresApproval: fc.boolean(),
    version: fc.integer({ min: 1, max: 10 }),
    createdBy: fc.string(),
    createdAt: fc.date(),
    updatedAt: fc.date(),
  });

  const configurationSetArb = fc.record({
    decisionEngine: fc.array(decisionEngineConfigArb, { minLength: 0, maxLength: 5 }),
    trustScore: fc.array(trustScoreConfigArb, { minLength: 0, maxLength: 5 }),
    vehicleConstraints: fc.array(vehicleConstraintConfigArb, { minLength: 0, maxLength: 5 }),
    slaManagement: fc.array(slaManagementConfigArb, { minLength: 0, maxLength: 5 }),
  }).map(configs => [
    ...configs.decisionEngine,
    ...configs.trustScore,
    ...configs.vehicleConstraints,
    ...configs.slaManagement,
  ]);

  describe('Property 25: Configuration Consistency Validation', () => {
    it('should always return a valid consistency result structure', async () => {
      await fc.assert(
        fc.asyncProperty(
          configurationSetArb,
          async (configurations) => {
            // Setup mock
            mockConfigurationService.getAllConfigurations.mockResolvedValue(configurations);

            // Execute
            const result = await service.validateSystemConsistency();

            // Verify result structure integrity
            expect(result).toHaveProperty('isConsistent');
            expect(result).toHaveProperty('violations');
            expect(result).toHaveProperty('checkedAt');
            expect(result).toHaveProperty('totalConfigurations');

            expect(typeof result.isConsistent).toBe('boolean');
            expect(Array.isArray(result.violations)).toBe(true);
            expect(result.checkedAt).toBeInstanceOf(Date);
            expect(typeof result.totalConfigurations).toBe('number');
            expect(result.totalConfigurations).toBe(configurations.length);

            // Verify violation structure if any exist
            for (const violation of result.violations) {
              expect(violation).toHaveProperty('type');
              expect(violation).toHaveProperty('severity');
              expect(violation).toHaveProperty('configurationId');
              expect(violation).toHaveProperty('configurationKey');
              expect(violation).toHaveProperty('message');
              expect(violation).toHaveProperty('details');

              expect(['MISSING_DEPENDENCY', 'INVALID_RELATIONSHIP', 'CONSTRAINT_CONFLICT', 'BUSINESS_RULE_VIOLATION']).toContain(violation.type);
              expect(['ERROR', 'WARNING', 'INFO']).toContain(violation.severity);
              expect(typeof violation.message).toBe('string');
            }
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should detect vehicle constraint violations when 2W limits >= 4W limits', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.float({ min: 100, max: 1000 }), // 2W weight
          fc.float({ min: 50, max: 500 }),   // 4W weight (intentionally lower)
          fc.float({ min: 5, max: 20 }),     // 2W volume
          fc.float({ min: 1, max: 10 }),     // 4W volume (intentionally lower)
          async (weight2W, weight4W, volume2W, volume4W) => {
            const configurations: SystemConfiguration[] = [
              {
                id: 'weight-2w',
                category: 'VEHICLE_CONSTRAINTS',
                key: 'MAX_WEIGHT_KG_2W',
                value: weight2W,
                dataType: 'NUMBER',
                description: '2W weight limit',
                validation: [],
                isActive: true,
                requiresApproval: false,
                version: 1,
                createdBy: 'test',
                createdAt: new Date(),
                updatedAt: new Date(),
              },
              {
                id: 'weight-4w',
                category: 'VEHICLE_CONSTRAINTS',
                key: 'MAX_WEIGHT_KG_4W',
                value: weight4W,
                dataType: 'NUMBER',
                description: '4W weight limit',
                validation: [],
                isActive: true,
                requiresApproval: false,
                version: 1,
                createdBy: 'test',
                createdAt: new Date(),
                updatedAt: new Date(),
              },
              {
                id: 'volume-2w',
                category: 'VEHICLE_CONSTRAINTS',
                key: 'MAX_VOLUME_M3_2W',
                value: volume2W,
                dataType: 'NUMBER',
                description: '2W volume limit',
                validation: [],
                isActive: true,
                requiresApproval: false,
                version: 1,
                createdBy: 'test',
                createdAt: new Date(),
                updatedAt: new Date(),
              },
              {
                id: 'volume-4w',
                category: 'VEHICLE_CONSTRAINTS',
                key: 'MAX_VOLUME_M3_4W',
                value: volume4W,
                dataType: 'NUMBER',
                description: '4W volume limit',
                validation: [],
                isActive: true,
                requiresApproval: false,
                version: 1,
                createdBy: 'test',
                createdAt: new Date(),
                updatedAt: new Date(),
              },
            ];

            mockConfigurationService.getAllConfigurations.mockResolvedValue(configurations);

            // Execute
            const result = await service.validateSystemConsistency();

            // Should detect violations when 2W >= 4W
            if (weight2W >= weight4W) {
              const weightViolation = result.violations.find(v => 
                v.configurationKey === 'MAX_WEIGHT_KG_2W' && 
                v.type === 'BUSINESS_RULE_VIOLATION'
              );
              expect(weightViolation).toBeDefined();
              expect(weightViolation?.severity).toBe('ERROR');
            }

            if (volume2W >= volume4W) {
              const volumeViolation = result.violations.find(v => 
                v.configurationKey === 'MAX_VOLUME_M3_2W' && 
                v.type === 'BUSINESS_RULE_VIOLATION'
              );
              expect(volumeViolation).toBeDefined();
              expect(volumeViolation?.severity).toBe('ERROR');
            }

            // System should be inconsistent if violations exist
            const hasErrorViolations = result.violations.some(v => v.severity === 'ERROR');
            expect(result.isConsistent).toBe(!hasErrorViolations);
          }
        ),
        { numRuns: 50 }
      );
    });

    it('should detect trust score weight violations when weights do not sum to 1', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.float({ min: 0, max: 1 }),
          fc.float({ min: 0, max: 1 }),
          fc.float({ min: 0, max: 1 }),
          fc.float({ min: 0, max: 1 }),
          async (w1, w2, w3, w4) => {
            // Ensure weights don't sum to 1 (with some tolerance for floating point)
            const totalWeight = w1 + w2 + w3 + w4;
            fc.pre(Math.abs(totalWeight - 1) > 0.01); // Skip if too close to 1

            const configurations: SystemConfiguration[] = [
              {
                id: 'trust-weights',
                category: 'TRUST_SCORE',
                key: 'TRUST_SCORE_WEIGHTS',
                value: {
                  delivery_performance: w1,
                  reliability: w2,
                  quality: w3,
                  responsiveness: w4,
                },
                dataType: 'JSON',
                description: 'Trust score weights',
                validation: [],
                isActive: true,
                requiresApproval: false,
                version: 1,
                createdBy: 'test',
                createdAt: new Date(),
                updatedAt: new Date(),
              },
            ];

            mockConfigurationService.getAllConfigurations.mockResolvedValue(configurations);

            // Execute
            const result = await service.validateSystemConsistency();

            // Should detect weight sum violation
            const weightViolation = result.violations.find(v => 
              v.configurationKey === 'TRUST_SCORE_WEIGHTS' && 
              v.type === 'CONSTRAINT_CONFLICT'
            );
            expect(weightViolation).toBeDefined();
            expect(weightViolation?.severity).toBe('ERROR');
            expect(result.isConsistent).toBe(false);
          }
        ),
        { numRuns: 50 }
      );
    });

    it('should detect missing dependency violations for required configurations', async () => {
      await fc.assert(
        fc.asyncProperty(
          configurationCategoryArb,
          async (category) => {
            // Create incomplete configuration sets missing required keys
            const configurations: SystemConfiguration[] = [];

            // Add some random configurations but intentionally miss required ones
            if (category === 'DECISION_ENGINE') {
              // Missing required keys like MAX_ROUTE_DEVIATION_KM
              configurations.push({
                id: 'partial-config',
                category: 'DECISION_ENGINE',
                key: 'SHADOW_MODE_ENABLED',
                value: true,
                dataType: 'BOOLEAN',
                description: 'Shadow mode',
                validation: [],
                isActive: true,
                requiresApproval: false,
                version: 1,
                createdBy: 'test',
                createdAt: new Date(),
                updatedAt: new Date(),
              });
            }

            mockConfigurationService.getAllConfigurations.mockResolvedValue(configurations);

            // Execute
            const result = await service.validateSystemConsistency();

            // Should detect missing dependencies for categories with required configs
            if (category === 'DECISION_ENGINE') {
              const missingDeps = result.violations.filter(v => 
                v.type === 'MISSING_DEPENDENCY' && 
                ['MAX_ROUTE_DEVIATION_KM', 'MIN_CONFIDENCE_SCORE', 'SLA_SAFETY_BUFFER_MINUTES'].includes(v.configurationKey)
              );
              expect(missingDeps.length).toBeGreaterThan(0);
              
              // All missing dependency violations should be errors
              missingDeps.forEach(violation => {
                expect(violation.severity).toBe('ERROR');
              });
            }
          }
        ),
        { numRuns: 50 }
      );
    });

    it('should maintain consistency validation determinism for identical inputs', async () => {
      await fc.assert(
        fc.asyncProperty(
          configurationSetArb,
          async (configurations) => {
            mockConfigurationService.getAllConfigurations.mockResolvedValue(configurations);

            // Execute twice with identical inputs
            const result1 = await service.validateSystemConsistency();
            const result2 = await service.validateSystemConsistency();

            // Results should be identical (deterministic)
            expect(result1.isConsistent).toBe(result2.isConsistent);
            expect(result1.violations.length).toBe(result2.violations.length);
            expect(result1.totalConfigurations).toBe(result2.totalConfigurations);

            // Violation details should match
            for (let i = 0; i < result1.violations.length; i++) {
              const v1 = result1.violations[i];
              const v2 = result2.violations[i];
              expect(v1.type).toBe(v2.type);
              expect(v1.severity).toBe(v2.severity);
              expect(v1.configurationKey).toBe(v2.configurationKey);
              expect(v1.message).toBe(v2.message);
            }
          }
        ),
        { numRuns: 50 }
      );
    });

    it('should correctly classify violation severity levels', async () => {
      await fc.assert(
        fc.asyncProperty(
          configurationSetArb,
          async (configurations) => {
            mockConfigurationService.getAllConfigurations.mockResolvedValue(configurations);

            // Execute
            const result = await service.validateSystemConsistency();

            // Verify severity classification rules
            const errorViolations = result.violations.filter(v => v.severity === 'ERROR');
            const warningViolations = result.violations.filter(v => v.severity === 'WARNING');
            const infoViolations = result.violations.filter(v => v.severity === 'INFO');

            // System should be inconsistent only if there are ERROR violations
            if (errorViolations.length > 0) {
              expect(result.isConsistent).toBe(false);
            }

            // Certain violation types should always be errors
            const criticalViolationTypes = ['MISSING_DEPENDENCY', 'CONSTRAINT_CONFLICT'];
            const criticalViolations = result.violations.filter(v => 
              criticalViolationTypes.includes(v.type)
            );
            
            criticalViolations.forEach(violation => {
              expect(violation.severity).toBe('ERROR');
            });

            // All violations should have valid severity levels
            result.violations.forEach(violation => {
              expect(['ERROR', 'WARNING', 'INFO']).toContain(violation.severity);
            });
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});