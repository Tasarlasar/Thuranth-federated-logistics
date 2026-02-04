import { Injectable, BadRequestException, Logger } from '@nestjs/common';
import * as Joi from 'joi';
import { SystemConfiguration, ValidationRule, ValidationType } from '@thuranth/shared-types';

@Injectable()
export class ValidationService {
  private readonly logger = new Logger(ValidationService.name);

  async validateConfiguration(config: Partial<SystemConfiguration>): Promise<void> {
    // Basic schema validation
    const schema = Joi.object({
      category: Joi.string().valid(
        'DECISION_ENGINE',
        'TRUST_SCORE',
        'VEHICLE_CONSTRAINTS',
        'SLA_MANAGEMENT',
        'NOTIFICATION',
        'BLOCKCHAIN',
        'SYSTEM'
      ).required(),
      key: Joi.string().min(1).max(255).required(),
      value: Joi.any().required(),
      dataType: Joi.string().valid('STRING', 'NUMBER', 'BOOLEAN', 'JSON', 'ARRAY').required(),
      description: Joi.string().min(1).required(),
      validation: Joi.array().items(Joi.object({
        type: Joi.string().valid('REQUIRED', 'MIN_VALUE', 'MAX_VALUE', 'MIN_LENGTH', 'MAX_LENGTH', 'PATTERN', 'ENUM').required(),
        value: Joi.any().required(),
        message: Joi.string().required(),
      })).default([]),
      requiresApproval: Joi.boolean().default(false),
    });

    const { error } = schema.validate(config);
    if (error) {
      throw new BadRequestException(`Configuration validation failed: ${error.message}`);
    }

    // Validate data type consistency
    this.validateDataTypeConsistency(config.value, config.dataType);

    // Apply custom validation rules
    if (config.validation && config.validation.length > 0) {
      this.applyValidationRules(config.value, config.validation);
    }

    // Apply business rule validation
    await this.validateBusinessRules(config);
  }

  private validateDataTypeConsistency(value: any, dataType: string): void {
    switch (dataType) {
      case 'STRING':
        if (typeof value !== 'string') {
          throw new BadRequestException('Value must be a string');
        }
        break;
      case 'NUMBER':
        if (typeof value !== 'number' || isNaN(value)) {
          throw new BadRequestException('Value must be a valid number');
        }
        break;
      case 'BOOLEAN':
        if (typeof value !== 'boolean') {
          throw new BadRequestException('Value must be a boolean');
        }
        break;
      case 'JSON':
        if (typeof value !== 'object' || value === null || Array.isArray(value)) {
          throw new BadRequestException('Value must be a valid JSON object');
        }
        break;
      case 'ARRAY':
        if (!Array.isArray(value)) {
          throw new BadRequestException('Value must be an array');
        }
        break;
      default:
        throw new BadRequestException(`Unsupported data type: ${dataType}`);
    }
  }

  private applyValidationRules(value: any, rules: ValidationRule[]): void {
    for (const rule of rules) {
      switch (rule.type) {
        case 'REQUIRED':
          if (value === null || value === undefined || value === '') {
            throw new BadRequestException(rule.message);
          }
          break;
        case 'MIN_VALUE':
          if (typeof value === 'number' && value < rule.value) {
            throw new BadRequestException(rule.message);
          }
          break;
        case 'MAX_VALUE':
          if (typeof value === 'number' && value > rule.value) {
            throw new BadRequestException(rule.message);
          }
          break;
        case 'MIN_LENGTH':
          if ((typeof value === 'string' || Array.isArray(value)) && value.length < rule.value) {
            throw new BadRequestException(rule.message);
          }
          break;
        case 'MAX_LENGTH':
          if ((typeof value === 'string' || Array.isArray(value)) && value.length > rule.value) {
            throw new BadRequestException(rule.message);
          }
          break;
        case 'PATTERN':
          if (typeof value === 'string' && !new RegExp(rule.value).test(value)) {
            throw new BadRequestException(rule.message);
          }
          break;
        case 'ENUM':
          if (Array.isArray(rule.value) && !rule.value.includes(value)) {
            throw new BadRequestException(rule.message);
          }
          break;
        default:
          this.logger.warn(`Unknown validation rule type: ${rule.type}`);
      }
    }
  }

  private async validateBusinessRules(config: Partial<SystemConfiguration>): Promise<void> {
    // Category-specific business rule validation
    switch (config.category) {
      case 'DECISION_ENGINE':
        await this.validateDecisionEngineRules(config);
        break;
      case 'TRUST_SCORE':
        await this.validateTrustScoreRules(config);
        break;
      case 'VEHICLE_CONSTRAINTS':
        await this.validateVehicleConstraintRules(config);
        break;
      case 'SLA_MANAGEMENT':
        await this.validateSLAManagementRules(config);
        break;
      case 'NOTIFICATION':
        await this.validateNotificationRules(config);
        break;
      case 'BLOCKCHAIN':
        await this.validateBlockchainRules(config);
        break;
      case 'SYSTEM':
        await this.validateSystemRules(config);
        break;
    }
  }

  private async validateDecisionEngineRules(config: Partial<SystemConfiguration>): Promise<void> {
    const key = config.key;
    const value = config.value;

    switch (key) {
      case 'MAX_ROUTE_DEVIATION_KM':
        if (typeof value !== 'number' || value <= 0 || value > 50) {
          throw new BadRequestException('Max route deviation must be between 0 and 50 km');
        }
        break;
      case 'MIN_CONFIDENCE_SCORE':
        if (typeof value !== 'number' || value < 0 || value > 1) {
          throw new BadRequestException('Min confidence score must be between 0 and 1');
        }
        break;
      case 'SLA_SAFETY_BUFFER_MINUTES':
        if (typeof value !== 'number' || value < 0 || value > 120) {
          throw new BadRequestException('SLA safety buffer must be between 0 and 120 minutes');
        }
        break;
    }
  }

  private async validateTrustScoreRules(config: Partial<SystemConfiguration>): Promise<void> {
    const key = config.key;
    const value = config.value;

    switch (key) {
      case 'MIN_TRUST_SCORE':
        if (typeof value !== 'number' || value < 0 || value > 1) {
          throw new BadRequestException('Min trust score must be between 0 and 1');
        }
        break;
      case 'TRUST_SCORE_WEIGHTS':
        if (typeof value !== 'object' || !this.validateTrustScoreWeights(value)) {
          throw new BadRequestException('Trust score weights must be a valid object with weights summing to 1');
        }
        break;
    }
  }

  private validateTrustScoreWeights(weights: any): boolean {
    const requiredKeys = ['delivery_performance', 'reliability', 'quality', 'responsiveness'];
    const totalWeight = requiredKeys.reduce((sum, key) => {
      if (typeof weights[key] !== 'number' || weights[key] < 0 || weights[key] > 1) {
        return -1;
      }
      return sum + weights[key];
    }, 0);

    return Math.abs(totalWeight - 1) < 0.001; // Allow for floating point precision
  }

  private async validateVehicleConstraintRules(config: Partial<SystemConfiguration>): Promise<void> {
    const key = config.key;
    const value = config.value;

    switch (key) {
      case 'MAX_WEIGHT_KG_2W':
      case 'MAX_WEIGHT_KG_4W':
        if (typeof value !== 'number' || value <= 0 || value > 10000) {
          throw new BadRequestException('Max weight must be between 0 and 10000 kg');
        }
        break;
      case 'MAX_VOLUME_M3_2W':
      case 'MAX_VOLUME_M3_4W':
        if (typeof value !== 'number' || value <= 0 || value > 100) {
          throw new BadRequestException('Max volume must be between 0 and 100 m³');
        }
        break;
    }
  }

  private async validateSLAManagementRules(config: Partial<SystemConfiguration>): Promise<void> {
    const key = config.key;
    const value = config.value;

    switch (key) {
      case 'DEFAULT_SLA_HOURS':
        if (typeof value !== 'number' || value <= 0 || value > 168) {
          throw new BadRequestException('Default SLA hours must be between 0 and 168 (1 week)');
        }
        break;
      case 'SLA_RISK_THRESHOLD_PERCENT':
        if (typeof value !== 'number' || value < 0 || value > 100) {
          throw new BadRequestException('SLA risk threshold must be between 0 and 100 percent');
        }
        break;
    }
  }

  private async validateNotificationRules(config: Partial<SystemConfiguration>): Promise<void> {
    const key = config.key;
    const value = config.value;

    switch (key) {
      case 'NOTIFICATION_RETRY_ATTEMPTS':
        if (typeof value !== 'number' || value < 0 || value > 10) {
          throw new BadRequestException('Notification retry attempts must be between 0 and 10');
        }
        break;
      case 'NOTIFICATION_TIMEOUT_SECONDS':
        if (typeof value !== 'number' || value <= 0 || value > 300) {
          throw new BadRequestException('Notification timeout must be between 0 and 300 seconds');
        }
        break;
    }
  }

  private async validateBlockchainRules(config: Partial<SystemConfiguration>): Promise<void> {
    const key = config.key;
    const value = config.value;

    switch (key) {
      case 'BLOCKCHAIN_RETRY_ATTEMPTS':
        if (typeof value !== 'number' || value < 0 || value > 10) {
          throw new BadRequestException('Blockchain retry attempts must be between 0 and 10');
        }
        break;
      case 'BLOCKCHAIN_TIMEOUT_SECONDS':
        if (typeof value !== 'number' || value <= 0 || value > 300) {
          throw new BadRequestException('Blockchain timeout must be between 0 and 300 seconds');
        }
        break;
    }
  }

  private async validateSystemRules(config: Partial<SystemConfiguration>): Promise<void> {
    const key = config.key;
    const value = config.value;

    switch (key) {
      case 'LOG_LEVEL':
        const validLogLevels = ['error', 'warn', 'info', 'debug', 'verbose'];
        if (typeof value !== 'string' || !validLogLevels.includes(value.toLowerCase())) {
          throw new BadRequestException(`Log level must be one of: ${validLogLevels.join(', ')}`);
        }
        break;
      case 'MAX_CONCURRENT_REQUESTS':
        if (typeof value !== 'number' || value <= 0 || value > 10000) {
          throw new BadRequestException('Max concurrent requests must be between 1 and 10000');
        }
        break;
    }
  }
}