import { SystemConfiguration } from '@thuranth/shared-types';

export const defaultConfigurations: Partial<SystemConfiguration>[] = [
  // Decision Engine Configurations
  {
    category: 'DECISION_ENGINE',
    key: 'MAX_ROUTE_DEVIATION_KM',
    value: 10,
    dataType: 'NUMBER',
    description: 'Maximum allowed route deviation in kilometers for consolidation',
    validation: [
      { type: 'MIN_VALUE', value: 0, message: 'Route deviation must be positive' },
      { type: 'MAX_VALUE', value: 50, message: 'Route deviation cannot exceed 50km' },
    ],
    requiresApproval: true,
  },
  {
    category: 'DECISION_ENGINE',
    key: 'MIN_CONFIDENCE_SCORE',
    value: 0.7,
    dataType: 'NUMBER',
    description: 'Minimum confidence score required for consolidation approval',
    validation: [
      { type: 'MIN_VALUE', value: 0, message: 'Confidence score must be between 0 and 1' },
      { type: 'MAX_VALUE', value: 1, message: 'Confidence score must be between 0 and 1' },
    ],
    requiresApproval: true,
  },
  {
    category: 'DECISION_ENGINE',
    key: 'SLA_SAFETY_BUFFER_MINUTES',
    value: 30,
    dataType: 'NUMBER',
    description: 'Safety buffer in minutes to maintain before SLA deadline',
    validation: [
      { type: 'MIN_VALUE', value: 0, message: 'Safety buffer must be positive' },
      { type: 'MAX_VALUE', value: 120, message: 'Safety buffer cannot exceed 120 minutes' },
    ],
    requiresApproval: true,
  },
  {
    category: 'DECISION_ENGINE',
    key: 'SHADOW_MODE_ENABLED',
    value: false,
    dataType: 'BOOLEAN',
    description: 'Enable shadow mode for testing decisions without execution',
    validation: [],
    requiresApproval: false,
  },

  // Trust Score Configurations
  {
    category: 'TRUST_SCORE',
    key: 'MIN_TRUST_SCORE',
    value: 0.6,
    dataType: 'NUMBER',
    description: 'Minimum trust score required for partner participation',
    validation: [
      { type: 'MIN_VALUE', value: 0, message: 'Trust score must be between 0 and 1' },
      { type: 'MAX_VALUE', value: 1, message: 'Trust score must be between 0 and 1' },
    ],
    requiresApproval: true,
  },
  {
    category: 'TRUST_SCORE',
    key: 'TRUST_SCORE_WEIGHTS',
    value: {
      delivery_performance: 0.4,
      reliability: 0.3,
      quality: 0.2,
      responsiveness: 0.1,
    },
    dataType: 'JSON',
    description: 'Weights for different components of trust score calculation',
    validation: [],
    requiresApproval: true,
  },
  {
    category: 'TRUST_SCORE',
    key: 'SCORE_UPDATE_FREQUENCY_HOURS',
    value: 24,
    dataType: 'NUMBER',
    description: 'Frequency in hours for trust score recalculation',
    validation: [
      { type: 'MIN_VALUE', value: 1, message: 'Update frequency must be at least 1 hour' },
      { type: 'MAX_VALUE', value: 168, message: 'Update frequency cannot exceed 1 week' },
    ],
    requiresApproval: false,
  },

  // Vehicle Constraint Configurations
  {
    category: 'VEHICLE_CONSTRAINTS',
    key: 'MAX_WEIGHT_KG_2W',
    value: 50,
    dataType: 'NUMBER',
    description: 'Maximum weight capacity in kg for 2-wheeler vehicles',
    validation: [
      { type: 'MIN_VALUE', value: 1, message: 'Weight capacity must be positive' },
      { type: 'MAX_VALUE', value: 200, message: 'Weight capacity too high for 2-wheelers' },
    ],
    requiresApproval: true,
  },
  {
    category: 'VEHICLE_CONSTRAINTS',
    key: 'MAX_WEIGHT_KG_4W',
    value: 1000,
    dataType: 'NUMBER',
    description: 'Maximum weight capacity in kg for 4-wheeler vehicles',
    validation: [
      { type: 'MIN_VALUE', value: 100, message: 'Weight capacity too low for 4-wheelers' },
      { type: 'MAX_VALUE', value: 5000, message: 'Weight capacity too high' },
    ],
    requiresApproval: true,
  },
  {
    category: 'VEHICLE_CONSTRAINTS',
    key: 'MAX_VOLUME_M3_2W',
    value: 0.5,
    dataType: 'NUMBER',
    description: 'Maximum volume capacity in cubic meters for 2-wheeler vehicles',
    validation: [
      { type: 'MIN_VALUE', value: 0.1, message: 'Volume capacity must be positive' },
      { type: 'MAX_VALUE', value: 2, message: 'Volume capacity too high for 2-wheelers' },
    ],
    requiresApproval: true,
  },
  {
    category: 'VEHICLE_CONSTRAINTS',
    key: 'MAX_VOLUME_M3_4W',
    value: 10,
    dataType: 'NUMBER',
    description: 'Maximum volume capacity in cubic meters for 4-wheeler vehicles',
    validation: [
      { type: 'MIN_VALUE', value: 1, message: 'Volume capacity too low for 4-wheelers' },
      { type: 'MAX_VALUE', value: 50, message: 'Volume capacity too high' },
    ],
    requiresApproval: true,
  },

  // SLA Management Configurations
  {
    category: 'SLA_MANAGEMENT',
    key: 'DEFAULT_SLA_HOURS',
    value: 24,
    dataType: 'NUMBER',
    description: 'Default SLA commitment in hours for deliveries',
    validation: [
      { type: 'MIN_VALUE', value: 1, message: 'SLA must be at least 1 hour' },
      { type: 'MAX_VALUE', value: 168, message: 'SLA cannot exceed 1 week' },
    ],
    requiresApproval: true,
  },
  {
    category: 'SLA_MANAGEMENT',
    key: 'SLA_RISK_THRESHOLD_PERCENT',
    value: 20,
    dataType: 'NUMBER',
    description: 'Risk threshold percentage for SLA violation alerts',
    validation: [
      { type: 'MIN_VALUE', value: 0, message: 'Risk threshold must be positive' },
      { type: 'MAX_VALUE', value: 100, message: 'Risk threshold cannot exceed 100%' },
    ],
    requiresApproval: false,
  },

  // Notification Configurations
  {
    category: 'NOTIFICATION',
    key: 'NOTIFICATION_RETRY_ATTEMPTS',
    value: 3,
    dataType: 'NUMBER',
    description: 'Number of retry attempts for failed notifications',
    validation: [
      { type: 'MIN_VALUE', value: 0, message: 'Retry attempts must be non-negative' },
      { type: 'MAX_VALUE', value: 10, message: 'Too many retry attempts' },
    ],
    requiresApproval: false,
  },
  {
    category: 'NOTIFICATION',
    key: 'NOTIFICATION_TIMEOUT_SECONDS',
    value: 30,
    dataType: 'NUMBER',
    description: 'Timeout in seconds for notification delivery',
    validation: [
      { type: 'MIN_VALUE', value: 5, message: 'Timeout too short' },
      { type: 'MAX_VALUE', value: 300, message: 'Timeout too long' },
    ],
    requiresApproval: false,
  },

  // Blockchain Configurations
  {
    category: 'BLOCKCHAIN',
    key: 'BLOCKCHAIN_RETRY_ATTEMPTS',
    value: 5,
    dataType: 'NUMBER',
    description: 'Number of retry attempts for blockchain transactions',
    validation: [
      { type: 'MIN_VALUE', value: 1, message: 'At least 1 retry attempt required' },
      { type: 'MAX_VALUE', value: 10, message: 'Too many retry attempts' },
    ],
    requiresApproval: false,
  },
  {
    category: 'BLOCKCHAIN',
    key: 'BLOCKCHAIN_TIMEOUT_SECONDS',
    value: 60,
    dataType: 'NUMBER',
    description: 'Timeout in seconds for blockchain operations',
    validation: [
      { type: 'MIN_VALUE', value: 10, message: 'Timeout too short for blockchain' },
      { type: 'MAX_VALUE', value: 300, message: 'Timeout too long' },
    ],
    requiresApproval: false,
  },

  // System Configurations
  {
    category: 'SYSTEM',
    key: 'LOG_LEVEL',
    value: 'info',
    dataType: 'STRING',
    description: 'System logging level',
    validation: [
      { 
        type: 'ENUM', 
        value: ['error', 'warn', 'info', 'debug', 'verbose'], 
        message: 'Log level must be one of: error, warn, info, debug, verbose' 
      },
    ],
    requiresApproval: false,
  },
  {
    category: 'SYSTEM',
    key: 'MAX_CONCURRENT_REQUESTS',
    value: 1000,
    dataType: 'NUMBER',
    description: 'Maximum number of concurrent requests the system can handle',
    validation: [
      { type: 'MIN_VALUE', value: 1, message: 'Must allow at least 1 concurrent request' },
      { type: 'MAX_VALUE', value: 10000, message: 'Too many concurrent requests' },
    ],
    requiresApproval: true,
  },
];

export const defaultTemplates = [
  {
    name: 'Conservative Decision Engine',
    description: 'Conservative settings for decision engine with strict constraints',
    category: 'DECISION_ENGINE',
    configurations: [
      {
        key: 'MAX_ROUTE_DEVIATION_KM',
        value: 5,
        dataType: 'NUMBER',
        description: 'Conservative route deviation limit',
        validation: [
          { type: 'MIN_VALUE', value: 0, message: 'Route deviation must be positive' },
          { type: 'MAX_VALUE', value: 50, message: 'Route deviation cannot exceed 50km' },
        ],
        requiresApproval: true,
      },
      {
        key: 'MIN_CONFIDENCE_SCORE',
        value: 0.8,
        dataType: 'NUMBER',
        description: 'High confidence threshold for conservative approach',
        validation: [
          { type: 'MIN_VALUE', value: 0, message: 'Confidence score must be between 0 and 1' },
          { type: 'MAX_VALUE', value: 1, message: 'Confidence score must be between 0 and 1' },
        ],
        requiresApproval: true,
      },
      {
        key: 'SLA_SAFETY_BUFFER_MINUTES',
        value: 60,
        dataType: 'NUMBER',
        description: 'Large safety buffer for conservative approach',
        validation: [
          { type: 'MIN_VALUE', value: 0, message: 'Safety buffer must be positive' },
          { type: 'MAX_VALUE', value: 120, message: 'Safety buffer cannot exceed 120 minutes' },
        ],
        requiresApproval: true,
      },
    ],
    isDefault: true,
  },
  {
    name: 'Aggressive Decision Engine',
    description: 'Aggressive settings for maximum consolidation opportunities',
    category: 'DECISION_ENGINE',
    configurations: [
      {
        key: 'MAX_ROUTE_DEVIATION_KM',
        value: 20,
        dataType: 'NUMBER',
        description: 'Higher route deviation for more opportunities',
        validation: [
          { type: 'MIN_VALUE', value: 0, message: 'Route deviation must be positive' },
          { type: 'MAX_VALUE', value: 50, message: 'Route deviation cannot exceed 50km' },
        ],
        requiresApproval: true,
      },
      {
        key: 'MIN_CONFIDENCE_SCORE',
        value: 0.5,
        dataType: 'NUMBER',
        description: 'Lower confidence threshold for more opportunities',
        validation: [
          { type: 'MIN_VALUE', value: 0, message: 'Confidence score must be between 0 and 1' },
          { type: 'MAX_VALUE', value: 1, message: 'Confidence score must be between 0 and 1' },
        ],
        requiresApproval: true,
      },
      {
        key: 'SLA_SAFETY_BUFFER_MINUTES',
        value: 15,
        dataType: 'NUMBER',
        description: 'Smaller safety buffer for aggressive approach',
        validation: [
          { type: 'MIN_VALUE', value: 0, message: 'Safety buffer must be positive' },
          { type: 'MAX_VALUE', value: 120, message: 'Safety buffer cannot exceed 120 minutes' },
        ],
        requiresApproval: true,
      },
    ],
    isDefault: false,
  },
];