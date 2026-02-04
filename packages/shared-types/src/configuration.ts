export interface SystemConfiguration {
  id: string;
  category: ConfigurationCategory;
  key: string;
  value: any;
  dataType: ConfigurationDataType;
  description: string;
  validation: ValidationRule[];
  isActive: boolean;
  requiresApproval: boolean;
  version: number;
  createdBy: string;
  approvedBy?: string;
  createdAt: Date;
  approvedAt?: Date;
  updatedAt: Date;
}

export type ConfigurationCategory =
  | 'DECISION_ENGINE'
  | 'TRUST_SCORE'
  | 'VEHICLE_CONSTRAINTS'
  | 'SLA_MANAGEMENT'
  | 'NOTIFICATION'
  | 'BLOCKCHAIN'
  | 'SYSTEM';

export type ConfigurationDataType =
  | 'STRING'
  | 'NUMBER'
  | 'BOOLEAN'
  | 'JSON'
  | 'ARRAY';

export interface ValidationRule {
  type: ValidationType;
  value: any;
  message: string;
}

export type ValidationType =
  | 'REQUIRED'
  | 'MIN_VALUE'
  | 'MAX_VALUE'
  | 'MIN_LENGTH'
  | 'MAX_LENGTH'
  | 'PATTERN'
  | 'ENUM';

export interface ConfigurationTemplate {
  id: string;
  name: string;
  description: string;
  category: ConfigurationCategory;
  configurations: Partial<SystemConfiguration>[];
  isDefault: boolean;
}

export interface ConfigurationChange {
  id: string;
  configurationId: string;
  oldValue: any;
  newValue: any;
  reason: string;
  requestedBy: string;
  approvedBy?: string;
  status: ChangeStatus;
  requestedAt: Date;
  approvedAt?: Date;
  appliedAt?: Date;
}

export type ChangeStatus =
  | 'PENDING'
  | 'APPROVED'
  | 'REJECTED'
  | 'APPLIED'
  | 'ROLLED_BACK';
