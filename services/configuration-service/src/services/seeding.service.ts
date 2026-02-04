import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigurationService } from './configuration.service';
import { TemplateService } from './template.service';
import { defaultConfigurations, defaultTemplates } from '../seeds/default-configurations';

@Injectable()
export class SeedingService implements OnModuleInit {
  private readonly logger = new Logger(SeedingService.name);

  constructor(
    private configurationService: ConfigurationService,
    private templateService: TemplateService,
  ) {}

  async onModuleInit() {
    if (process.env.NODE_ENV === 'development') {
      await this.seedDefaultData();
    }
  }

  async seedDefaultData() {
    this.logger.log('Starting default data seeding...');

    try {
      // Seed default configurations
      await this.seedConfigurations();
      
      // Seed default templates
      await this.seedTemplates();

      this.logger.log('Default data seeding completed successfully');
    } catch (error) {
      this.logger.error('Failed to seed default data:', error.message);
    }
  }

  private async seedConfigurations() {
    this.logger.log('Seeding default configurations...');

    for (const configData of defaultConfigurations) {
      try {
        // Check if configuration already exists
        const existing = await this.configurationService.getConfigurationByKey(
          configData.category,
          configData.key,
        ).catch(() => null);

        if (!existing) {
          await this.configurationService.createConfiguration(configData, 'system');
          this.logger.log(`Created configuration: ${configData.category}.${configData.key}`);
        } else {
          this.logger.debug(`Configuration already exists: ${configData.category}.${configData.key}`);
        }
      } catch (error) {
        this.logger.error(`Failed to seed configuration ${configData.category}.${configData.key}:`, error.message);
      }
    }
  }

  private async seedTemplates() {
    this.logger.log('Seeding default templates...');

    for (const templateData of defaultTemplates) {
      try {
        // Check if template already exists
        const existingTemplates = await this.templateService.getAllTemplates(templateData.category as any);
        const existing = existingTemplates.find(t => t.name === templateData.name);

        if (!existing) {
          await this.templateService.createTemplate(templateData as any);
          this.logger.log(`Created template: ${templateData.name}`);
        } else {
          this.logger.debug(`Template already exists: ${templateData.name}`);
        }
      } catch (error) {
        this.logger.error(`Failed to seed template ${templateData.name}:`, error.message);
      }
    }
  }

  async resetToDefaults() {
    this.logger.log('Resetting system to default configurations...');

    try {
      // Get all current configurations
      const currentConfigs = await this.configurationService.getAllConfigurations();

      // Delete all current configurations
      for (const config of currentConfigs) {
        await this.configurationService.deleteConfiguration(config.id, 'system');
      }

      // Re-seed default configurations
      await this.seedConfigurations();

      this.logger.log('System reset to defaults completed');
    } catch (error) {
      this.logger.error('Failed to reset to defaults:', error.message);
      throw error;
    }
  }
}