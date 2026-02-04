import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  Query,
  HttpCode,
  HttpStatus,
  UseGuards,
  Request,
} from '@nestjs/common';
import { ConfigurationService } from '../services/configuration.service';
import { ChangeManagementService } from '../services/change-management.service';
import { TemplateService } from '../services/template.service';
import { ConsistencyService } from '../services/consistency.service';
import {
  SystemConfiguration,
  ConfigurationCategory,
  ConfigurationChange,
  ConfigurationTemplate,
} from '@thuranth/shared-types';
import { CreateConfigurationDto, UpdateConfigurationDto, ApprovalDto } from '../dto/configuration.dto';

@Controller('configurations')
export class ConfigurationController {
  constructor(
    private configurationService: ConfigurationService,
    private changeManagementService: ChangeManagementService,
    private templateService: TemplateService,
    private consistencyService: ConsistencyService,
  ) {}

  @Get()
  async getAllConfigurations(
    @Query('category') category?: ConfigurationCategory,
  ): Promise<SystemConfiguration[]> {
    if (category) {
      return this.configurationService.getConfigurationsByCategory(category);
    }
    return this.configurationService.getAllConfigurations();
  }

  @Get(':id')
  async getConfiguration(@Param('id') id: string): Promise<SystemConfiguration> {
    return this.configurationService.getConfiguration(id);
  }

  @Get('by-key/:category/:key')
  async getConfigurationByKey(
    @Param('category') category: ConfigurationCategory,
    @Param('key') key: string,
  ): Promise<SystemConfiguration> {
    return this.configurationService.getConfigurationByKey(category, key);
  }

  @Post()
  async createConfiguration(
    @Body() createDto: CreateConfigurationDto,
    @Request() req: any,
  ): Promise<SystemConfiguration> {
    const userId = req.user?.id || 'system'; // In real implementation, extract from JWT
    return this.configurationService.createConfiguration(createDto, userId);
  }

  @Put(':id')
  async updateConfiguration(
    @Param('id') id: string,
    @Body() updateDto: UpdateConfigurationDto,
    @Request() req: any,
  ): Promise<SystemConfiguration> {
    const userId = req.user?.id || 'system';
    return this.configurationService.updateConfiguration(id, updateDto, userId, updateDto.reason || 'Configuration update');
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteConfiguration(
    @Param('id') id: string,
    @Request() req: any,
  ): Promise<void> {
    const userId = req.user?.id || 'system';
    return this.configurationService.deleteConfiguration(id, userId);
  }

  @Get(':id/history')
  async getConfigurationHistory(@Param('id') id: string): Promise<ConfigurationChange[]> {
    return this.configurationService.getConfigurationHistory(id);
  }

  @Post(':id/rollback/:version')
  async rollbackConfiguration(
    @Param('id') id: string,
    @Param('version') version: number,
    @Request() req: any,
  ): Promise<SystemConfiguration> {
    const userId = req.user?.id || 'system';
    return this.configurationService.rollbackConfiguration(id, version, userId);
  }

  // Change Management Endpoints
  @Get('changes/pending')
  async getPendingChanges(): Promise<ConfigurationChange[]> {
    return this.changeManagementService.getPendingChanges();
  }

  @Get('changes/:changeId')
  async getChange(@Param('changeId') changeId: string): Promise<ConfigurationChange> {
    return this.changeManagementService.getChangeById(changeId);
  }

  @Post('changes/:changeId/approve')
  async approveChange(
    @Param('changeId') changeId: string,
    @Request() req: any,
  ): Promise<ConfigurationChange> {
    const userId = req.user?.id || 'system';
    return this.changeManagementService.approveChange(changeId, userId);
  }

  @Post('changes/:changeId/reject')
  async rejectChange(
    @Param('changeId') changeId: string,
    @Body() approvalDto: ApprovalDto,
    @Request() req: any,
  ): Promise<ConfigurationChange> {
    const userId = req.user?.id || 'system';
    return this.changeManagementService.rejectChange(changeId, userId, approvalDto.reason);
  }

  @Get('changes/history')
  async getChangeHistory(
    @Query('configurationId') configurationId?: string,
  ): Promise<ConfigurationChange[]> {
    return this.changeManagementService.getChangeHistory(configurationId);
  }

  @Post('changes/:changeId/rollback')
  async rollbackChange(
    @Param('changeId') changeId: string,
    @Request() req: any,
  ): Promise<ConfigurationChange> {
    const userId = req.user?.id || 'system';
    return this.changeManagementService.rollbackChange(changeId, userId);
  }

  // Template Management Endpoints
  @Get('templates')
  async getAllTemplates(
    @Query('category') category?: ConfigurationCategory,
  ): Promise<ConfigurationTemplate[]> {
    return this.templateService.getAllTemplates(category);
  }

  @Get('templates/:id')
  async getTemplate(@Param('id') id: string): Promise<ConfigurationTemplate> {
    return this.templateService.getTemplate(id);
  }

  @Post('templates')
  async createTemplate(
    @Body() templateData: Partial<ConfigurationTemplate>,
    @Request() req: any,
  ): Promise<ConfigurationTemplate> {
    return this.templateService.createTemplate(templateData);
  }

  @Post('templates/:id/apply')
  async applyTemplate(
    @Param('id') templateId: string,
    @Request() req: any,
  ): Promise<SystemConfiguration[]> {
    const userId = req.user?.id || 'system';
    return this.templateService.applyTemplate(templateId, userId);
  }

  // Consistency Validation Endpoints
  @Post('validate-consistency')
  async validateConsistency(): Promise<{ isConsistent: boolean; violations: any[] }> {
    return this.consistencyService.validateSystemConsistency();
  }

  @Get('health')
  async getHealthStatus(): Promise<{ status: string; timestamp: string; version: string }> {
    return {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      version: '1.0.0',
    };
  }
}