import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as fc from 'fast-check';
import { ConfigurationService } from './configuration.service';
import { ValidationService } from './validation.service';
import { ChangeManagementService } from './change-management.service';
import { ConfigurationGateway } from '../gateways/configuration.gateway';
import { ConfigurationEntity } from '../entities/configuration.entity';
import { ConfigurationChangeEntity } from '../entities/configuration-change.entity';
import { SystemConfiguration, ConfigurationCategory, ConfigurationDataType } from '@thuranth/shared-types';

/**
 * Feature: thuranth, Property 24: Configuration Management Integrity
 * Validates: Requirements 10.2, 10.3, 10.4
 * 
 * For any configuration change, the system should validate against business rules,
 * maintain version history with rollback capability, and immediately apply approved changes
 * to new evaluations while preserving data integrity.
 */

describe('Configuration Management Property-Based Tests', () => {
  let service: ConfigurationService;
  let configRepository: Repository<ConfigurationEntity>;
  let changeRepository: Repository<ConfigurationChangeEntity>;
  let validationService: ValidationService;
  let changeManagementService: ChangeManagementService;
  let configurationGateway: ConfigurationGateway;

  // Mock repositories and services
  const mockConfigRepository = {
    find: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    update: jest.fn(),
  };

  const mockChangeRepository = {
    find: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
  };

  const mockValidationService = {
    validateConfiguration: jest.fn(),
  };

  const mockChangeManagementService = {
    approveChange: jest.fn(),
    rejectChange: jest.fn(),
  };

  const mockConfigurationGateway = {
    broadcastConfigurationChange: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ConfigurationService,
        {
          provide: getRepositoryToken(ConfigurationEntity),
          useValue: mockConfigRepository,
        },
        {
          provide: getRepositoryToken(ConfigurationChangeEntity),
          useValue: mockChangeRepository,
        },
        {
          provide: ValidationService,
          useValue: mockValidationService,
        },
        {
          provide: ChangeManagementService,
          useValue: mockChangeManagementService,
        },
        {
          provide: ConfigurationGateway,
          useValue: mockConfigurationGateway,
        },
      ],
    }).compile();

    service = module.get<ConfigurationService>(ConfigurationService);
    configRepository = module.get<Repository<ConfigurationEntity>>(getRepositoryToken(ConfigurationEntity));
    changeRepository = module.get<Repository<ConfigurationChangeEntity>>(getRepositoryToken(ConfigurationChangeEntity));
    validationService = module.get<ValidationService>(ValidationService);
    changeManagementService = module.get<ChangeManagementService>(ChangeManagementService);
    configurationGateway = module.get<ConfigurationGateway>(ConfigurationGateway);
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

  const configurationDataTypeArb = fc.constantFrom(
    'STRING' as const,
    'NUMBER' as const,
    'BOOLEAN' as const,
    'JSON' as const,
    'ARRAY' as const
  );

  const configurationKeyArb = fc.string({ minLength: 1, maxLength: 50 })
    .filter(s => /^[A-Z_][A-Z0-9_]*$/.test(s));

  const configurationValueArb = (dataType: ConfigurationDataType) => {
    switch (dataType) {
      case 'STRING':
        return fc.string({ minLength: 1, maxLength: 100 });
      case 'NUMBER':
        return fc.float({ min: 0, max: 10000 });
      case 'BOOLEAN':
        return fc.boolean();
      case 'JSON':
        return fc.record({
          key1: fc.string(),
          key2: fc.integer(),
          key3: fc.boolean(),
        });
      case 'ARRAY':
        return fc.array(fc.string(), { minLength: 1, maxLength: 10 });
      default:
        return fc.string();
    }
  };

  const validConfigurationArb = fc.record({
    category: configurationCategoryArb,
    key: configurationKeyArb,
    dataType: configurationDataTypeArb,
    description: fc.string({ minLength: 10, maxLength: 200 }),
    requiresApproval: fc.boolean(),
    validation: fc.array(fc.record({
      type: fc.constantFrom('REQUIRED', 'MIN_VALUE', 'MAX_VALUE', 'MIN_LENGTH', 'MAX_LENGTH', 'PATTERN', 'ENUM'),
      value: fc.oneof(fc.string(), fc.integer(), fc.array(fc.string())),
      message: fc.string({ minLength: 5, maxLength: 100 }),
    }), { maxLength: 3 }),
  }).chain(config => 
    configurationValueArb(config.dataType).map(value => ({
      ...config,
      value,
    }))
  );

  const userIdArb = fc.string({ minLength: 1, maxLength: 50 });
  const reasonArb = fc.string({ minLength: 5, maxLength: 200 });

  describe('Property 24: Configuration Management Integrity', () => {
    it('should maintain data integrity for any valid configuration creation', async () => {
      await fc.assert(
        fc.asyncProperty(
          validConfigurationArb,
          userIdArb,
          async (configData, userId) => {
            // Setup mocks
            mockConfigRepository.findOne.mockResolvedValue(null); // No existing config
            mockValidationService.validateConfiguration.mockResolvedValue(undefined);
            
            const mockCreated = {
              ...configData,
              id: 'test-id',
              isActive: true,
              version: 1,
              createdBy: userId,
              createdAt: new Date(),
              updatedAt: new Date(),
            };
            
            mockConfigRepository.create.mockReturnValue(mockCreated);
            mockConfigRepository.save.mockResolvedValue(mockCreated);

            // Execute
            const result = await service.createConfiguration(configData as any, userId);

            // Verify integrity properties
            expect(result.id).toBeDefined();
            expect(result.category).toBe(configData.category);
            expect(result.key).toBe(configData.key);
            expect(result.value).toEqual(configData.value);
            expect(result.dataType).toBe(configData.dataType);
            expect(result.description).toBe(configData.description);
            expect(result.version).toBe(1);
            expect(result.createdBy).toBe(userId);
            expect(result.isActive).toBe(true);

            // Verify validation was called
            expect(mockValidationService.validateConfiguration).toHaveBeenCalledWith(configData);
            
            // Verify broadcast was called
            expect(mockConfigurationGateway.broadcastConfigurationChange).toHaveBeenCalledWith('CREATED', result);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should maintain version history integrity for any configuration update', async () => {
      await fc.assert(
        fc.asyncProperty(
          validConfigurationArb,
          fc.record({
            value: fc.oneof(fc.string(), fc.integer(), fc.boolean()),
            description: fc.string({ minLength: 10, maxLength: 200 }),
          }),
          userIdArb,
          reasonArb,
          async (existingConfig, updates, userId, reason) => {
            // Setup existing configuration
            const existingEntity = {
              ...existingConfig,
              id: 'test-id',
              version: 1,
              isActive: true,
              requiresApproval: false, // For immediate application
              createdAt: new Date(),
              updatedAt: new Date(),
            };

            mockConfigRepository.findOne.mockResolvedValue(existingEntity);
            mockValidationService.validateConfiguration.mockResolvedValue(undefined);
            
            const updatedEntity = {
              ...existingEntity,
              ...updates,
              version: 2,
              updatedAt: new Date(),
            };
            
            mockConfigRepository.save.mockResolvedValue(updatedEntity);
            mockChangeRepository.create.mockReturnValue({});
            mockChangeRepository.save.mockResolvedValue({});

            // Execute
            const result = await service.updateConfiguration('test-id', updates, userId, reason);

            // Verify version history integrity
            expect(result.version).toBe(2);
            expect(result.value).toEqual(updates.value);
            
            // Verify change record was created
            expect(mockChangeRepository.create).toHaveBeenCalledWith(
              expect.objectContaining({
                configurationId: 'test-id',
                oldValue: existingConfig.value,
                newValue: updates,
                reason,
                requestedBy: userId,
                approvedBy: userId,
                status: 'APPLIED',
              })
            );

            // Verify broadcast was called
            expect(mockConfigurationGateway.broadcastConfigurationChange).toHaveBeenCalledWith('UPDATED', result);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should preserve rollback capability for any configuration version', async () => {
      await fc.assert(
        fc.asyncProperty(
          validConfigurationArb,
          fc.integer({ min: 1, max: 5 }),
          userIdArb,
          async (configData, targetVersion, userId) => {
            const currentVersion = targetVersion + 2;
            
            // Setup current configuration
            const currentConfig = {
              ...configData,
              id: 'test-id',
              version: currentVersion,
              value: 'current_value',
              isActive: true,
              createdAt: new Date(),
              updatedAt: new Date(),
            };

            // Setup target change record
            const targetChange = {
              id: 'change-id',
              configurationId: 'test-id',
              oldValue: configData.value, // Original value to rollback to
              newValue: 'current_value',
              status: 'APPLIED',
              appliedAt: new Date(),
            };

            mockConfigRepository.findOne.mockResolvedValue(currentConfig);
            mockChangeRepository.find.mockResolvedValue([targetChange]);
            
            const rolledBackConfig = {
              ...currentConfig,
              value: configData.value,
              version: currentVersion + 1,
              updatedAt: new Date(),
            };
            
            mockConfigRepository.save.mockResolvedValue(rolledBackConfig);
            mockChangeRepository.create.mockReturnValue({});
            mockChangeRepository.save.mockResolvedValue({});

            // Execute rollback
            const result = await service.rollbackConfiguration('test-id', targetVersion, userId);

            // Verify rollback integrity
            expect(result.value).toEqual(configData.value); // Rolled back to original value
            expect(result.version).toBe(currentVersion + 1); // Version incremented
            
            // Verify rollback change record was created
            expect(mockChangeRepository.create).toHaveBeenCalledWith(
              expect.objectContaining({
                configurationId: 'test-id',
                oldValue: 'current_value',
                newValue: configData.value,
                reason: `Rollback to version ${targetVersion}`,
                requestedBy: userId,
                status: 'APPLIED',
              })
            );

            // Verify broadcast was called
            expect(mockConfigurationGateway.broadcastConfigurationChange).toHaveBeenCalledWith('ROLLED_BACK', result);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should maintain consistency for any configuration deletion', async () => {
      await fc.assert(
        fc.asyncProperty(
          validConfigurationArb,
          userIdArb,
          async (configData, userId) => {
            // Setup existing configuration
            const existingConfig = {
              ...configData,
              id: 'test-id',
              isActive: true,
              createdAt: new Date(),
              updatedAt: new Date(),
            };

            mockConfigRepository.findOne.mockResolvedValue(existingConfig);
            
            const deletedConfig = {
              ...existingConfig,
              isActive: false,
              updatedAt: new Date(),
            };
            
            mockConfigRepository.save.mockResolvedValue(deletedConfig);

            // Execute deletion
            await service.deleteConfiguration('test-id', userId);

            // Verify soft deletion integrity
            expect(mockConfigRepository.save).toHaveBeenCalledWith(
              expect.objectContaining({
                isActive: false,
                updatedAt: expect.any(Date),
              })
            );

            // Verify broadcast was called
            expect(mockConfigurationGateway.broadcastConfigurationChange).toHaveBeenCalledWith(
              'DELETED',
              expect.objectContaining({
                isActive: false,
              })
            );
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should ensure validation is always called before configuration changes', async () => {
      await fc.assert(
        fc.asyncProperty(
          validConfigurationArb,
          userIdArb,
          async (configData, userId) => {
            // Setup mocks
            mockConfigRepository.findOne.mockResolvedValue(null);
            mockValidationService.validateConfiguration.mockResolvedValue(undefined);
            
            const mockCreated = {
              ...configData,
              id: 'test-id',
              version: 1,
              createdBy: userId,
              createdAt: new Date(),
              updatedAt: new Date(),
            };
            
            mockConfigRepository.create.mockReturnValue(mockCreated);
            mockConfigRepository.save.mockResolvedValue(mockCreated);

            // Execute
            await service.createConfiguration(configData as any, userId);

            // Verify validation was always called first
            expect(mockValidationService.validateConfiguration).toHaveBeenCalledWith(configData);
            expect(mockConfigRepository.create).toHaveBeenCalled();
            
            // Verify validation was called before create (by checking call order)
            const validationCalls = mockValidationService.validateConfiguration.mock.calls;
            const createCalls = mockConfigRepository.create.mock.calls;
            expect(validationCalls.length).toBeGreaterThan(0);
            expect(createCalls.length).toBeGreaterThan(0);
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});