import { Injectable, Logger, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigurationEntity } from '../entities/configuration.entity';
import { ConfigurationChangeEntity } from '../entities/configuration-change.entity';
import { ValidationService } from './validation.service';
import { ChangeManagementService } from './change-management.service';
import { ConfigurationGateway } from '../gateways/configuration.gateway';
import { SystemConfiguration, ConfigurationCategory, ConfigurationChange } from '@thuranth/shared-types';

@Injectable()
export class ConfigurationService {
  private readonly logger = new Logger(ConfigurationService.name);

  constructor(
    @InjectRepository(ConfigurationEntity)
    private configRepository: Repository<ConfigurationEntity>,
    @InjectRepository(ConfigurationChangeEntity)
    private changeRepository: Repository<ConfigurationChangeEntity>,
    private validationService: ValidationService,
    private changeManagementService: ChangeManagementService,
    private configurationGateway: ConfigurationGateway,
  ) {}

  async getAllConfigurations(): Promise<SystemConfiguration[]> {
    const configurations = await this.configRepository.find({
      where: { isActive: true },
      order: { category: 'ASC', key: 'ASC' },
    });

    return configurations.map(this.mapEntityToInterface);
  }

  async getConfigurationsByCategory(category: ConfigurationCategory): Promise<SystemConfiguration[]> {
    const configurations = await this.configRepository.find({
      where: { category, isActive: true },
      order: { key: 'ASC' },
    });

    return configurations.map(this.mapEntityToInterface);
  }

  async getConfiguration(id: string): Promise<SystemConfiguration> {
    const configuration = await this.configRepository.findOne({
      where: { id, isActive: true },
    });

    if (!configuration) {
      throw new NotFoundException(`Configuration with ID ${id} not found`);
    }

    return this.mapEntityToInterface(configuration);
  }

  async getConfigurationByKey(category: ConfigurationCategory, key: string): Promise<SystemConfiguration> {
    const configuration = await this.configRepository.findOne({
      where: { category, key, isActive: true },
    });

    if (!configuration) {
      throw new NotFoundException(`Configuration ${category}.${key} not found`);
    }

    return this.mapEntityToInterface(configuration);
  }

  async createConfiguration(
    configData: Partial<SystemConfiguration>,
    userId: string,
  ): Promise<SystemConfiguration> {
    // Validate the configuration data
    await this.validationService.validateConfiguration(configData);

    // Check for duplicate key in category
    const existing = await this.configRepository.findOne({
      where: { category: configData.category, key: configData.key },
    });

    if (existing) {
      throw new BadRequestException(`Configuration ${configData.category}.${configData.key} already exists`);
    }

    const configuration = this.configRepository.create({
      ...configData,
      createdBy: userId,
      version: 1,
    });

    const saved = await this.configRepository.save(configuration);
    const result = this.mapEntityToInterface(saved);

    // Broadcast configuration change
    this.configurationGateway.broadcastConfigurationChange('CREATED', result);

    this.logger.log(`Configuration created: ${result.category}.${result.key} by ${userId}`);
    return result;
  }

  async updateConfiguration(
    id: string,
    updates: Partial<SystemConfiguration>,
    userId: string,
    reason: string,
  ): Promise<SystemConfiguration> {
    const configuration = await this.configRepository.findOne({ where: { id } });
    if (!configuration) {
      throw new NotFoundException(`Configuration with ID ${id} not found`);
    }

    // Validate the updated configuration
    const updatedConfig = { ...configuration, ...updates };
    await this.validationService.validateConfiguration(updatedConfig);

    // Check if approval is required
    if (configuration.requiresApproval) {
      return this.requestConfigurationChange(id, updates, userId, reason);
    }

    // Apply changes immediately
    return this.applyConfigurationChange(id, updates, userId, reason);
  }

  private async requestConfigurationChange(
    configurationId: string,
    newValue: any,
    userId: string,
    reason: string,
  ): Promise<SystemConfiguration> {
    const configuration = await this.configRepository.findOne({ where: { id: configurationId } });
    
    const change = this.changeRepository.create({
      configurationId,
      oldValue: configuration.value,
      newValue,
      reason,
      requestedBy: userId,
      status: 'PENDING',
    });

    await this.changeRepository.save(change);

    this.logger.log(`Configuration change requested: ${configurationId} by ${userId}`);
    
    // Return current configuration (unchanged)
    return this.mapEntityToInterface(configuration);
  }

  private async applyConfigurationChange(
    configurationId: string,
    updates: any,
    userId: string,
    reason: string,
  ): Promise<SystemConfiguration> {
    const configuration = await this.configRepository.findOne({ where: { id: configurationId } });
    const oldValue = configuration.value;

    // Update configuration
    Object.assign(configuration, updates);
    configuration.version += 1;
    configuration.updatedAt = new Date();

    const saved = await this.configRepository.save(configuration);

    // Record the change
    const change = this.changeRepository.create({
      configurationId,
      oldValue,
      newValue: updates,
      reason,
      requestedBy: userId,
      approvedBy: userId,
      status: 'APPLIED',
      approvedAt: new Date(),
      appliedAt: new Date(),
    });

    await this.changeRepository.save(change);

    const result = this.mapEntityToInterface(saved);

    // Broadcast configuration change
    this.configurationGateway.broadcastConfigurationChange('UPDATED', result);

    this.logger.log(`Configuration updated: ${result.category}.${result.key} by ${userId}`);
    return result;
  }

  async approveConfigurationChange(changeId: string, userId: string): Promise<ConfigurationChange> {
    return this.changeManagementService.approveChange(changeId, userId);
  }

  async rejectConfigurationChange(changeId: string, userId: string, reason: string): Promise<ConfigurationChange> {
    return this.changeManagementService.rejectChange(changeId, userId, reason);
  }

  async rollbackConfiguration(configurationId: string, version: number, userId: string): Promise<SystemConfiguration> {
    const configuration = await this.configRepository.findOne({ where: { id: configurationId } });
    if (!configuration) {
      throw new NotFoundException(`Configuration with ID ${configurationId} not found`);
    }

    // Find the change record for the target version
    const changes = await this.changeRepository.find({
      where: { configurationId, status: 'APPLIED' },
      order: { appliedAt: 'DESC' },
      skip: configuration.version - version,
      take: 1,
    });

    const targetChange = changes[0];

    if (!targetChange) {
      throw new NotFoundException(`Version ${version} not found for configuration ${configurationId}`);
    }

    // Apply rollback
    configuration.value = targetChange.oldValue;
    configuration.version += 1;
    configuration.updatedAt = new Date();

    const saved = await this.configRepository.save(configuration);

    // Record rollback
    const rollbackChange = this.changeRepository.create({
      configurationId,
      oldValue: targetChange.newValue,
      newValue: targetChange.oldValue,
      reason: `Rollback to version ${version}`,
      requestedBy: userId,
      approvedBy: userId,
      status: 'APPLIED',
      approvedAt: new Date(),
      appliedAt: new Date(),
    });

    await this.changeRepository.save(rollbackChange);

    const result = this.mapEntityToInterface(saved);

    // Broadcast configuration change
    this.configurationGateway.broadcastConfigurationChange('ROLLED_BACK', result);

    this.logger.log(`Configuration rolled back: ${result.category}.${result.key} to version ${version} by ${userId}`);
    return result;
  }

  async getConfigurationHistory(configurationId: string): Promise<ConfigurationChange[]> {
    const changes = await this.changeRepository.find({
      where: { configurationId },
      order: { requestedAt: 'DESC' },
    });

    return changes.map(change => ({
      id: change.id,
      configurationId: change.configurationId,
      oldValue: change.oldValue,
      newValue: change.newValue,
      reason: change.reason,
      requestedBy: change.requestedBy,
      approvedBy: change.approvedBy,
      status: change.status,
      requestedAt: change.requestedAt,
      approvedAt: change.approvedAt,
      appliedAt: change.appliedAt,
    }));
  }

  async deleteConfiguration(id: string, userId: string): Promise<void> {
    const configuration = await this.configRepository.findOne({ where: { id } });
    if (!configuration) {
      throw new NotFoundException(`Configuration with ID ${id} not found`);
    }

    // Soft delete by marking as inactive
    configuration.isActive = false;
    configuration.updatedAt = new Date();
    await this.configRepository.save(configuration);

    // Broadcast configuration deletion
    this.configurationGateway.broadcastConfigurationChange('DELETED', this.mapEntityToInterface(configuration));

    this.logger.log(`Configuration deleted: ${configuration.category}.${configuration.key} by ${userId}`);
  }

  private mapEntityToInterface(entity: ConfigurationEntity): SystemConfiguration {
    return {
      id: entity.id,
      category: entity.category,
      key: entity.key,
      value: entity.value,
      dataType: entity.dataType,
      description: entity.description,
      validation: entity.validation,
      isActive: entity.isActive,
      requiresApproval: entity.requiresApproval,
      version: entity.version,
      createdBy: entity.createdBy,
      approvedBy: entity.approvedBy,
      createdAt: entity.createdAt,
      approvedAt: entity.approvedAt,
      updatedAt: entity.updatedAt,
    };
  }
}