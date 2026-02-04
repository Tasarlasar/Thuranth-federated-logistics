import { IsString, IsEnum, IsBoolean, IsArray, IsOptional, IsNotEmpty, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { ConfigurationCategory, ConfigurationDataType, ValidationRule } from '@thuranth/shared-types';

export class ValidationRuleDto implements ValidationRule {
  @IsString()
  @IsEnum(['REQUIRED', 'MIN_VALUE', 'MAX_VALUE', 'MIN_LENGTH', 'MAX_LENGTH', 'PATTERN', 'ENUM'])
  type: 'REQUIRED' | 'MIN_VALUE' | 'MAX_VALUE' | 'MIN_LENGTH' | 'MAX_LENGTH' | 'PATTERN' | 'ENUM';

  @IsNotEmpty()
  value: any;

  @IsString()
  @IsNotEmpty()
  message: string;
}

export class CreateConfigurationDto {
  @IsEnum(['DECISION_ENGINE', 'TRUST_SCORE', 'VEHICLE_CONSTRAINTS', 'SLA_MANAGEMENT', 'NOTIFICATION', 'BLOCKCHAIN', 'SYSTEM'])
  category: ConfigurationCategory;

  @IsString()
  @IsNotEmpty()
  key: string;

  @IsNotEmpty()
  value: any;

  @IsEnum(['STRING', 'NUMBER', 'BOOLEAN', 'JSON', 'ARRAY'])
  dataType: ConfigurationDataType;

  @IsString()
  @IsNotEmpty()
  description: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ValidationRuleDto)
  @IsOptional()
  validation?: ValidationRule[];

  @IsBoolean()
  @IsOptional()
  requiresApproval?: boolean;
}

export class UpdateConfigurationDto {
  @IsString()
  @IsOptional()
  key?: string;

  @IsOptional()
  value?: any;

  @IsEnum(['STRING', 'NUMBER', 'BOOLEAN', 'JSON', 'ARRAY'])
  @IsOptional()
  dataType?: ConfigurationDataType;

  @IsString()
  @IsOptional()
  description?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ValidationRuleDto)
  @IsOptional()
  validation?: ValidationRule[];

  @IsBoolean()
  @IsOptional()
  requiresApproval?: boolean;

  @IsString()
  @IsOptional()
  reason?: string;
}

export class ApprovalDto {
  @IsString()
  @IsNotEmpty()
  reason: string;
}

export class CreateTemplateDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsString()
  @IsNotEmpty()
  description: string;

  @IsEnum(['DECISION_ENGINE', 'TRUST_SCORE', 'VEHICLE_CONSTRAINTS', 'SLA_MANAGEMENT', 'NOTIFICATION', 'BLOCKCHAIN', 'SYSTEM'])
  category: ConfigurationCategory;

  @IsArray()
  @IsNotEmpty()
  configurations: any[];

  @IsBoolean()
  @IsOptional()
  isDefault?: boolean;
}