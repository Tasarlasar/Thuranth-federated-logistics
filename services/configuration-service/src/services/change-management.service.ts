import { Injectable, Logger, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigurationChangeEntity } from '../entities/configuration-change.entity';
import { ConfigurationEntity } from '../entities/configuration.entity';
import { ConfigurationGateway } from '../gateways/configuration.gateway';
import { ConfigurationChange } from '@thuranth/shared-types';

@Injectable()
export class ChangeManagementService {
  private readonly logger = new Logger(ChangeManagementService.name);

  constructor(
    @InjectRepository(ConfigurationChangeEntity)
    private changeRepository: Repository<ConfigurationChangeEntity>,
    @InjectRepository(ConfigurationEntity)
    private configRepository: Repository<ConfigurationEntity>,
    private configurationGateway: ConfigurationGateway,
  ) {}

  async getPendingChanges(): Promise<ConfigurationChange[]> {
    const changes = await this.changeRepository.find({
      where: { status: 'PENDING' },
      relations: ['configuration'],
      order: { requestedAt: 'ASC' },
    });

    return changes.map(this.mapEntityToInterface);
  }

  async getChangeById(changeId: string): Promise<ConfigurationChange> {
    const change = await this.changeRepository.findOne({
      where: { id: changeId },
      relations: ['configuration'],
    });

    if (!change) {
      throw new NotFoundException(`Configuration change with ID ${changeId} not found`);
    }

    return this.mapEntityToInterface(change);
  }

  async approveChange(changeId: string, userId: string): Promise<ConfigurationChange> {
    const change = await this.changeRepository.findOne({
      where: { id: changeId },
      relations: ['configuration'],
    });

    if (!change) {
      throw new NotFoundException(`Configuration change with ID ${changeId} not found`);
    }

    if (change.status !== 'PENDING') {
      throw new BadRequestException(`Change ${changeId} is not in pending status`);
    }

    // Update the change status
    change.status = 'APPROVED';
    change.approvedBy = userId;
    change.approvedAt = new Date();

    await this.changeRepository.save(change);

    // Apply the change to the configuration
    await this.applyApprovedChange(change);

    const result = this.mapEntityToInterface(change);

    // Broadcast change approval
    this.configurationGateway.broadcastChangeApproval(result);

    this.logger.log(`Configuration change approved: ${changeId} by ${userId}`);
    return result;
  }

  async rejectChange(changeId: string, userId: string, reason: string): Promise<ConfigurationChange> {
    const change = await this.changeRepository.findOne({
      where: { id: changeId },
      relations: ['configuration'],
    });

    if (!change) {
      throw new NotFoundException(`Configuration change with ID ${changeId} not found`);
    }

    if (change.status !== 'PENDING') {
      throw new BadRequestException(`Change ${changeId} is not in pending status`);
    }

    // Update the change status
    change.status = 'REJECTED';
    change.approvedBy = userId;
    change.approvedAt = new Date();
    change.reason = `${change.reason} | Rejection reason: ${reason}`;

    await this.changeRepository.save(change);

    const result = this.mapEntityToInterface(change);

    // Broadcast change rejection
    this.configurationGateway.broadcastChangeRejection(result);

    this.logger.log(`Configuration change rejected: ${changeId} by ${userId}. Reason: ${reason}`);
    return result;
  }

  private async applyApprovedChange(change: ConfigurationChangeEntity): Promise<void> {
    const configuration = await this.configRepository.findOne({
      where: { id: change.configurationId },
    });

    if (!configuration) {
      throw new NotFoundException(`Configuration ${change.configurationId} not found`);
    }

    // Apply the change
    configuration.value = change.newValue;
    configuration.version += 1;
    configuration.approvedBy = change.approvedBy;
    configuration.approvedAt = change.approvedAt;
    configuration.updatedAt = new Date();

    await this.configRepository.save(configuration);

    // Update change status to applied
    change.status = 'APPLIED';
    change.appliedAt = new Date();
    await this.changeRepository.save(change);

    // Broadcast configuration update
    this.configurationGateway.broadcastConfigurationChange('UPDATED', {
      id: configuration.id,
      category: configuration.category,
      key: configuration.key,
      value: configuration.value,
      dataType: configuration.dataType,
      description: configuration.description,
      validation: configuration.validation,
      isActive: configuration.isActive,
      requiresApproval: configuration.requiresApproval,
      version: configuration.version,
      createdBy: configuration.createdBy,
      approvedBy: configuration.approvedBy,
      createdAt: configuration.createdAt,
      approvedAt: configuration.approvedAt,
      updatedAt: configuration.updatedAt,
    });

    this.logger.log(`Configuration change applied: ${change.id} to ${configuration.category}.${configuration.key}`);
  }

  async getChangeHistory(configurationId?: string): Promise<ConfigurationChange[]> {
    const whereClause = configurationId ? { configurationId } : {};
    
    const changes = await this.changeRepository.find({
      where: whereClause,
      relations: ['configuration'],
      order: { requestedAt: 'DESC' },
    });

    return changes.map(this.mapEntityToInterface);
  }

  async rollbackChange(changeId: string, userId: string): Promise<ConfigurationChange> {
    const change = await this.changeRepository.findOne({
      where: { id: changeId },
      relations: ['configuration'],
    });

    if (!change) {
      throw new NotFoundException(`Configuration change with ID ${changeId} not found`);
    }

    if (change.status !== 'APPLIED') {
      throw new BadRequestException(`Change ${changeId} is not in applied status`);
    }

    const configuration = await this.configRepository.findOne({
      where: { id: change.configurationId },
    });

    if (!configuration) {
      throw new NotFoundException(`Configuration ${change.configurationId} not found`);
    }

    // Create rollback change record
    const rollbackChange = this.changeRepository.create({
      configurationId: change.configurationId,
      oldValue: change.newValue,
      newValue: change.oldValue,
      reason: `Rollback of change ${changeId}`,
      requestedBy: userId,
      approvedBy: userId,
      status: 'APPLIED',
      requestedAt: new Date(),
      approvedAt: new Date(),
      appliedAt: new Date(),
    });

    await this.changeRepository.save(rollbackChange);

    // Apply rollback to configuration
    configuration.value = change.oldValue;
    configuration.version += 1;
    configuration.approvedBy = userId;
    configuration.approvedAt = new Date();
    configuration.updatedAt = new Date();

    await this.configRepository.save(configuration);

    // Update original change status
    change.status = 'ROLLED_BACK';
    await this.changeRepository.save(change);

    const result = this.mapEntityToInterface(rollbackChange);

    // Broadcast rollback
    this.configurationGateway.broadcastConfigurationChange('ROLLED_BACK', {
      id: configuration.id,
      category: configuration.category,
      key: configuration.key,
      value: configuration.value,
      dataType: configuration.dataType,
      description: configuration.description,
      validation: configuration.validation,
      isActive: configuration.isActive,
      requiresApproval: configuration.requiresApproval,
      version: configuration.version,
      createdBy: configuration.createdBy,
      approvedBy: configuration.approvedBy,
      createdAt: configuration.createdAt,
      approvedAt: configuration.approvedAt,
      updatedAt: configuration.updatedAt,
    });

    this.logger.log(`Configuration change rolled back: ${changeId} by ${userId}`);
    return result;
  }

  private mapEntityToInterface(entity: ConfigurationChangeEntity): ConfigurationChange {
    return {
      id: entity.id,
      configurationId: entity.configurationId,
      oldValue: entity.oldValue,
      newValue: entity.newValue,
      reason: entity.reason,
      requestedBy: entity.requestedBy,
      approvedBy: entity.approvedBy,
      status: entity.status,
      requestedAt: entity.requestedAt,
      approvedAt: entity.approvedAt,
      appliedAt: entity.appliedAt,
    };
  }
}