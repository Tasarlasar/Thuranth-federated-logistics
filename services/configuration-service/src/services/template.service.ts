import { Injectable, Logger, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigurationTemplateEntity } from '../entities/configuration-template.entity';
import { ConfigurationService } from './configuration.service';
import { ValidationService } from './validation.service';
import { ConfigurationTemplate, ConfigurationCategory, SystemConfiguration } from '@thuranth/shared-types';

@Injectable()
export class TemplateService {
  private readonly logger = new Logger(TemplateService.name);

  constructor(
    @InjectRepository(ConfigurationTemplateEntity)
    private templateRepository: Repository<ConfigurationTemplateEntity>,
    private configurationService: ConfigurationService,
    private validationService: ValidationService,
  ) {}

  async getAllTemplates(category?: ConfigurationCategory): Promise<ConfigurationTemplate[]> {
    const whereClause = category ? { category } : {};
    
    const templates = await this.templateRepository.find({
      where: whereClause,
      order: { name: 'ASC' },
    });

    return templates.map(this.mapEntityToInterface);
  }

  async getTemplate(id: string): Promise<ConfigurationTemplate> {
    const template = await this.templateRepository.findOne({ where: { id } });
    
    if (!template) {
      throw new NotFoundException(`Template with ID ${id} not found`);
    }

    return this.mapEntityToInterface(template);
  }

  async createTemplate(templateData: Partial<ConfigurationTemplate>): Promise<ConfigurationTemplate> {
    // Validate template data
    await this.validateTemplateData(templateData);

    // Check for duplicate name in category
    const existing = await this.templateRepository.findOne({
      where: { name: templateData.name, category: templateData.category },
    });

    if (existing) {
      throw new BadRequestException(`Template ${templateData.name} already exists in category ${templateData.category}`);
    }

    const template = this.templateRepository.create(templateData);
    const saved = await this.templateRepository.save(template);

    this.logger.log(`Template created: ${saved.name} for category ${saved.category}`);
    return this.mapEntityToInterface(saved);
  }

  async updateTemplate(id: string, updates: Partial<ConfigurationTemplate>): Promise<ConfigurationTemplate> {
    const template = await this.templateRepository.findOne({ where: { id } });
    
    if (!template) {
      throw new NotFoundException(`Template with ID ${id} not found`);
    }

    // Validate updated template data
    const updatedTemplate = { ...template, ...updates };
    await this.validateTemplateData(updatedTemplate);

    Object.assign(template, updates);
    template.updatedAt = new Date();

    const saved = await this.templateRepository.save(template);

    this.logger.log(`Template updated: ${saved.name}`);
    return this.mapEntityToInterface(saved);
  }

  async deleteTemplate(id: string): Promise<void> {
    const template = await this.templateRepository.findOne({ where: { id } });
    
    if (!template) {
      throw new NotFoundException(`Template with ID ${id} not found`);
    }

    await this.templateRepository.remove(template);

    this.logger.log(`Template deleted: ${template.name}`);
  }

  async applyTemplate(templateId: string, userId: string): Promise<SystemConfiguration[]> {
    const template = await this.templateRepository.findOne({ where: { id: templateId } });
    
    if (!template) {
      throw new NotFoundException(`Template with ID ${templateId} not found`);
    }

    const createdConfigurations: SystemConfiguration[] = [];

    // Apply each configuration in the template
    for (const configData of template.configurations) {
      try {
        // Check if configuration already exists
        const existing = await this.configurationService.getConfigurationByKey(
          configData.category,
          configData.key,
        ).catch(() => null);

        if (existing) {
          this.logger.warn(`Configuration ${configData.category}.${configData.key} already exists, skipping`);
          continue;
        }

        // Create the configuration
        const configuration = await this.configurationService.createConfiguration(
          {
            ...configData,
            category: configData.category || template.category,
          },
          userId,
        );

        createdConfigurations.push(configuration);
      } catch (error) {
        this.logger.error(`Failed to create configuration ${configData.category}.${configData.key}:`, error.message);
        // Continue with other configurations instead of failing the entire template application
      }
    }

    this.logger.log(`Template applied: ${template.name}, created ${createdConfigurations.length} configurations`);
    return createdConfigurations;
  }

  async getDefaultTemplates(): Promise<ConfigurationTemplate[]> {
    const templates = await this.templateRepository.find({
      where: { isDefault: true },
      order: { category: 'ASC', name: 'ASC' },
    });

    return templates.map(this.mapEntityToInterface);
  }

  async setDefaultTemplate(templateId: string): Promise<ConfigurationTemplate> {
    const template = await this.templateRepository.findOne({ where: { id: templateId } });
    
    if (!template) {
      throw new NotFoundException(`Template with ID ${templateId} not found`);
    }

    // Remove default flag from other templates in the same category
    await this.templateRepository.update(
      { category: template.category, isDefault: true },
      { isDefault: false },
    );

    // Set this template as default
    template.isDefault = true;
    template.updatedAt = new Date();

    const saved = await this.templateRepository.save(template);

    this.logger.log(`Template set as default: ${saved.name} for category ${saved.category}`);
    return this.mapEntityToInterface(saved);
  }

  private async validateTemplateData(templateData: Partial<ConfigurationTemplate>): Promise<void> {
    if (!templateData.name || templateData.name.trim().length === 0) {
      throw new BadRequestException('Template name is required');
    }

    if (!templateData.description || templateData.description.trim().length === 0) {
      throw new BadRequestException('Template description is required');
    }

    if (!templateData.category) {
      throw new BadRequestException('Template category is required');
    }

    if (!templateData.configurations || !Array.isArray(templateData.configurations) || templateData.configurations.length === 0) {
      throw new BadRequestException('Template must contain at least one configuration');
    }

    // Validate each configuration in the template
    for (const configData of templateData.configurations) {
      try {
        await this.validationService.validateConfiguration({
          ...configData,
          category: configData.category || templateData.category,
        });
      } catch (error) {
        throw new BadRequestException(`Invalid configuration in template: ${error.message}`);
      }
    }

    // Check for duplicate keys within the template
    const keys = templateData.configurations.map(config => `${config.category || templateData.category}.${config.key}`);
    const duplicateKeys = keys.filter((key, index) => keys.indexOf(key) !== index);
    
    if (duplicateKeys.length > 0) {
      throw new BadRequestException(`Template contains duplicate configuration keys: ${duplicateKeys.join(', ')}`);
    }
  }

  private mapEntityToInterface(entity: ConfigurationTemplateEntity): ConfigurationTemplate {
    return {
      id: entity.id,
      name: entity.name,
      description: entity.description,
      category: entity.category,
      configurations: entity.configurations,
      isDefault: entity.isDefault,
    };
  }
}