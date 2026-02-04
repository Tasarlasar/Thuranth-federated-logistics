import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigurationService } from './configuration.service';
import { ValidationService } from './validation.service';
import { ChangeManagementService } from './change-management.service';
import { ConfigurationGateway } from '../gateways/configuration.gateway';
import { ConfigurationEntity } from '../entities/configuration.entity';
import { ConfigurationChangeEntity } from '../entities/configuration-change.entity';
import { NotFoundException, BadRequestException } from '@nestjs/common';

describe('ConfigurationService', () => {
  let service: ConfigurationService;
  let configRepository: Repository<ConfigurationEntity>;
  let changeRepository: Repository<ConfigurationChangeEntity>;
  let validationService: ValidationService;
  let changeManagementService: ChangeManagementService;
  let configurationGateway: ConfigurationGateway;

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

  describe('getAllConfigurations', () => {
    it('should return all active configurations', async () => {
      const mockConfigurations = [
        {
          id: '1',
          category: 'DECISION_ENGINE',
          key: 'MAX_ROUTE_DEVIATION_KM',
          value: 10,
          dataType: 'NUMBER',
          description: 'Maximum route deviation in kilometers',
          validation: [],
          isActive: true,
          requiresApproval: false,
          version: 1,
          createdBy: 'system',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      mockConfigRepository.find.mockResolvedValue(mockConfigurations);

      const result = await service.getAllConfigurations();

      expect(configRepository.find).toHaveBeenCalledWith({
        where: { isActive: true },
        order: { category: 'ASC', key: 'ASC' },
      });
      expect(result).toHaveLength(1);
      expect(result[0].key).toBe('MAX_ROUTE_DEVIATION_KM');
    });
  });

  describe('getConfiguration', () => {
    it('should return configuration by id', async () => {
      const mockConfiguration = {
        id: '1',
        category: 'DECISION_ENGINE',
        key: 'MAX_ROUTE_DEVIATION_KM',
        value: 10,
        dataType: 'NUMBER',
        description: 'Maximum route deviation in kilometers',
        validation: [],
        isActive: true,
        requiresApproval: false,
        version: 1,
        createdBy: 'system',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockConfigRepository.findOne.mockResolvedValue(mockConfiguration);

      const result = await service.getConfiguration('1');

      expect(configRepository.findOne).toHaveBeenCalledWith({
        where: { id: '1', isActive: true },
      });
      expect(result.id).toBe('1');
    });

    it('should throw NotFoundException when configuration not found', async () => {
      mockConfigRepository.findOne.mockResolvedValue(null);

      await expect(service.getConfiguration('nonexistent')).rejects.toThrow(NotFoundException);
    });
  });

  describe('createConfiguration', () => {
    it('should create a new configuration', async () => {
      const configData = {
        category: 'DECISION_ENGINE' as const,
        key: 'TEST_CONFIG',
        value: 'test_value',
        dataType: 'STRING' as const,
        description: 'Test configuration',
        validation: [],
        requiresApproval: false,
      };

      const mockCreated = {
        ...configData,
        id: '1',
        isActive: true,
        version: 1,
        createdBy: 'user1',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockConfigRepository.findOne.mockResolvedValue(null); // No existing config
      mockValidationService.validateConfiguration.mockResolvedValue(undefined);
      mockConfigRepository.create.mockReturnValue(mockCreated);
      mockConfigRepository.save.mockResolvedValue(mockCreated);

      const result = await service.createConfiguration(configData, 'user1');

      expect(validationService.validateConfiguration).toHaveBeenCalledWith(configData);
      expect(configRepository.create).toHaveBeenCalledWith({
        ...configData,
        createdBy: 'user1',
        version: 1,
      });
      expect(configRepository.save).toHaveBeenCalledWith(mockCreated);
      expect(configurationGateway.broadcastConfigurationChange).toHaveBeenCalledWith('CREATED', result);
    });

    it('should throw BadRequestException for duplicate key', async () => {
      const configData = {
        category: 'DECISION_ENGINE' as const,
        key: 'EXISTING_CONFIG',
        value: 'test_value',
        dataType: 'STRING' as const,
        description: 'Test configuration',
      };

      const existingConfig = { id: '1', category: 'DECISION_ENGINE', key: 'EXISTING_CONFIG' };
      mockConfigRepository.findOne.mockResolvedValue(existingConfig);

      await expect(service.createConfiguration(configData, 'user1')).rejects.toThrow(BadRequestException);
    });
  });

  describe('updateConfiguration', () => {
    it('should update configuration immediately when approval not required', async () => {
      const existingConfig = {
        id: '1',
        category: 'DECISION_ENGINE',
        key: 'TEST_CONFIG',
        value: 'old_value',
        dataType: 'STRING',
        description: 'Test configuration',
        validation: [],
        isActive: true,
        requiresApproval: false,
        version: 1,
        createdBy: 'system',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const updates = { value: 'new_value' };
      const updatedConfig = { ...existingConfig, ...updates, version: 2 };

      mockConfigRepository.findOne.mockResolvedValue(existingConfig);
      mockValidationService.validateConfiguration.mockResolvedValue(undefined);
      mockConfigRepository.save.mockResolvedValue(updatedConfig);
      mockChangeRepository.create.mockReturnValue({});
      mockChangeRepository.save.mockResolvedValue({});

      const result = await service.updateConfiguration('1', updates, 'user1', 'Update test');

      expect(validationService.validateConfiguration).toHaveBeenCalled();
      expect(configRepository.save).toHaveBeenCalled();
      expect(result.value).toBe('new_value');
      expect(result.version).toBe(2);
    });
  });

  describe('deleteConfiguration', () => {
    it('should soft delete configuration', async () => {
      const existingConfig = {
        id: '1',
        category: 'DECISION_ENGINE',
        key: 'TEST_CONFIG',
        value: 'test_value',
        isActive: true,
        updatedAt: new Date(),
      };

      mockConfigRepository.findOne.mockResolvedValue(existingConfig);
      mockConfigRepository.save.mockResolvedValue({ ...existingConfig, isActive: false });

      await service.deleteConfiguration('1', 'user1');

      expect(configRepository.findOne).toHaveBeenCalledWith({ where: { id: '1' } });
      expect(configRepository.save).toHaveBeenCalledWith({
        ...existingConfig,
        isActive: false,
        updatedAt: expect.any(Date),
      });
    });

    it('should throw NotFoundException when configuration not found', async () => {
      mockConfigRepository.findOne.mockResolvedValue(null);

      await expect(service.deleteConfiguration('nonexistent', 'user1')).rejects.toThrow(NotFoundException);
    });
  });
});