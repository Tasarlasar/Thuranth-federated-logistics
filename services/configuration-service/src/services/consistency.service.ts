import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigurationEntity } from '../entities/configuration.entity';
import { ConfigurationService } from './configuration.service';
import { SystemConfiguration, ConfigurationCategory } from '@thuranth/shared-types';

interface ConsistencyViolation {
  type: 'MISSING_DEPENDENCY' | 'INVALID_RELATIONSHIP' | 'CONSTRAINT_CONFLICT' | 'BUSINESS_RULE_VIOLATION';
  severity: 'ERROR' | 'WARNING' | 'INFO';
  configurationId: string;
  configurationKey: string;
  message: string;
  details: any;
}

interface ConsistencyResult {
  isConsistent: boolean;
  violations: ConsistencyViolation[];
  checkedAt: Date;
  totalConfigurations: number;
}

@Injectable()
export class ConsistencyService {
  private readonly logger = new Logger(ConsistencyService.name);

  constructor(
    @InjectRepository(ConfigurationEntity)
    private configRepository: Repository<ConfigurationEntity>,
    private configurationService: ConfigurationService,
  ) {}

  async validateSystemConsistency(): Promise<ConsistencyResult> {
    this.logger.log('Starting system consistency validation');

    const configurations = await this.configurationService.getAllConfigurations();
    const violations: ConsistencyViolation[] = [];

    // Run all consistency checks
    violations.push(...await this.checkDecisionEngineConsistency(configurations));
    violations.push(...await this.checkTrustScoreConsistency(configurations));
    violations.push(...await this.checkVehicleConstraintConsistency(configurations));
    violations.push(...await this.checkSLAManagementConsistency(configurations));
    violations.push(...await this.checkNotificationConsistency(configurations));
    violations.push(...await this.checkBlockchainConsistency(configurations));
    violations.push(...await this.checkCrossCategoryConsistency(configurations));

    const result: ConsistencyResult = {
      isConsistent: violations.filter(v => v.severity === 'ERROR').length === 0,
      violations,
      checkedAt: new Date(),
      totalConfigurations: configurations.length,
    };

    this.logger.log(`Consistency validation completed: ${violations.length} violations found`);
    return result;
  }

  async validateConfigurationConsistency(configurationId: string): Promise<ConsistencyResult> {
    const configuration = await this.configurationService.getConfiguration(configurationId);
    const allConfigurations = await this.configurationService.getAllConfigurations();
    
    const violations: ConsistencyViolation[] = [];

    // Run category-specific consistency checks for this configuration
    switch (configuration.category) {
      case 'DECISION_ENGINE':
        violations.push(...await this.checkSingleDecisionEngineConsistency(configuration, allConfigurations));
        break;
      case 'TRUST_SCORE':
        violations.push(...await this.checkSingleTrustScoreConsistency(configuration, allConfigurations));
        break;
      case 'VEHICLE_CONSTRAINTS':
        violations.push(...await this.checkSingleVehicleConstraintConsistency(configuration, allConfigurations));
        break;
      case 'SLA_MANAGEMENT':
        violations.push(...await this.checkSingleSLAManagementConsistency(configuration, allConfigurations));
        break;
      case 'NOTIFICATION':
        violations.push(...await this.checkSingleNotificationConsistency(configuration, allConfigurations));
        break;
      case 'BLOCKCHAIN':
        violations.push(...await this.checkSingleBlockchainConsistency(configuration, allConfigurations));
        break;
    }

    return {
      isConsistent: violations.filter(v => v.severity === 'ERROR').length === 0,
      violations,
      checkedAt: new Date(),
      totalConfigurations: 1,
    };
  }

  private async checkDecisionEngineConsistency(configurations: SystemConfiguration[]): Promise<ConsistencyViolation[]> {
    const violations: ConsistencyViolation[] = [];
    const decisionConfigs = configurations.filter(c => c.category === 'DECISION_ENGINE');

    // Check required configurations exist
    const requiredKeys = ['MAX_ROUTE_DEVIATION_KM', 'MIN_CONFIDENCE_SCORE', 'SLA_SAFETY_BUFFER_MINUTES'];
    for (const key of requiredKeys) {
      const config = decisionConfigs.find(c => c.key === key);
      if (!config) {
        violations.push({
          type: 'MISSING_DEPENDENCY',
          severity: 'ERROR',
          configurationId: '',
          configurationKey: key,
          message: `Required decision engine configuration missing: ${key}`,
          details: { category: 'DECISION_ENGINE', requiredKey: key },
        });
      }
    }

    // Check value relationships
    const maxDeviation = decisionConfigs.find(c => c.key === 'MAX_ROUTE_DEVIATION_KM');
    const minConfidence = decisionConfigs.find(c => c.key === 'MIN_CONFIDENCE_SCORE');
    const slaBuffer = decisionConfigs.find(c => c.key === 'SLA_SAFETY_BUFFER_MINUTES');

    if (maxDeviation && typeof maxDeviation.value === 'number' && maxDeviation.value > 25) {
      violations.push({
        type: 'BUSINESS_RULE_VIOLATION',
        severity: 'WARNING',
        configurationId: maxDeviation.id,
        configurationKey: maxDeviation.key,
        message: 'Max route deviation exceeds recommended limit of 25km',
        details: { currentValue: maxDeviation.value, recommendedMax: 25 },
      });
    }

    if (minConfidence && slaBuffer) {
      // If confidence threshold is high, SLA buffer should also be higher
      if (minConfidence.value > 0.8 && slaBuffer.value < 30) {
        violations.push({
          type: 'INVALID_RELATIONSHIP',
          severity: 'WARNING',
          configurationId: minConfidence.id,
          configurationKey: minConfidence.key,
          message: 'High confidence threshold should be paired with higher SLA safety buffer',
          details: { 
            confidence: minConfidence.value, 
            slaBuffer: slaBuffer.value,
            recommendedMinBuffer: 30 
          },
        });
      }
    }

    return violations;
  }

  private async checkTrustScoreConsistency(configurations: SystemConfiguration[]): Promise<ConsistencyViolation[]> {
    const violations: ConsistencyViolation[] = [];
    const trustConfigs = configurations.filter(c => c.category === 'TRUST_SCORE');

    // Check required configurations
    const requiredKeys = ['MIN_TRUST_SCORE', 'TRUST_SCORE_WEIGHTS'];
    for (const key of requiredKeys) {
      const config = trustConfigs.find(c => c.key === key);
      if (!config) {
        violations.push({
          type: 'MISSING_DEPENDENCY',
          severity: 'ERROR',
          configurationId: '',
          configurationKey: key,
          message: `Required trust score configuration missing: ${key}`,
          details: { category: 'TRUST_SCORE', requiredKey: key },
        });
      }
    }

    // Validate trust score weights
    const weightsConfig = trustConfigs.find(c => c.key === 'TRUST_SCORE_WEIGHTS');
    if (weightsConfig && typeof weightsConfig.value === 'object') {
      const weights = weightsConfig.value;
      const requiredWeights = ['delivery_performance', 'reliability', 'quality', 'responsiveness'];
      
      for (const weight of requiredWeights) {
        if (!(weight in weights)) {
          violations.push({
            type: 'MISSING_DEPENDENCY',
            severity: 'ERROR',
            configurationId: weightsConfig.id,
            configurationKey: weightsConfig.key,
            message: `Missing trust score weight: ${weight}`,
            details: { missingWeight: weight, currentWeights: weights },
          });
        }
      }

      const totalWeight = requiredWeights.reduce((sum, key) => sum + (weights[key] || 0), 0);
      if (Math.abs(totalWeight - 1) > 0.001) {
        violations.push({
          type: 'CONSTRAINT_CONFLICT',
          severity: 'ERROR',
          configurationId: weightsConfig.id,
          configurationKey: weightsConfig.key,
          message: 'Trust score weights must sum to 1.0',
          details: { currentSum: totalWeight, expectedSum: 1.0 },
        });
      }
    }

    return violations;
  }

  private async checkVehicleConstraintConsistency(configurations: SystemConfiguration[]): Promise<ConsistencyViolation[]> {
    const violations: ConsistencyViolation[] = [];
    const vehicleConfigs = configurations.filter(c => c.category === 'VEHICLE_CONSTRAINTS');

    // Check that 2W constraints are stricter than 4W constraints
    const weight2W = vehicleConfigs.find(c => c.key === 'MAX_WEIGHT_KG_2W');
    const weight4W = vehicleConfigs.find(c => c.key === 'MAX_WEIGHT_KG_4W');
    const volume2W = vehicleConfigs.find(c => c.key === 'MAX_VOLUME_M3_2W');
    const volume4W = vehicleConfigs.find(c => c.key === 'MAX_VOLUME_M3_4W');

    if (weight2W && weight4W && weight2W.value >= weight4W.value) {
      violations.push({
        type: 'BUSINESS_RULE_VIOLATION',
        severity: 'ERROR',
        configurationId: weight2W.id,
        configurationKey: weight2W.key,
        message: '2-wheeler weight limit must be less than 4-wheeler weight limit',
        details: { 
          twoWheelerLimit: weight2W.value, 
          fourWheelerLimit: weight4W.value 
        },
      });
    }

    if (volume2W && volume4W && volume2W.value >= volume4W.value) {
      violations.push({
        type: 'BUSINESS_RULE_VIOLATION',
        severity: 'ERROR',
        configurationId: volume2W.id,
        configurationKey: volume2W.key,
        message: '2-wheeler volume limit must be less than 4-wheeler volume limit',
        details: { 
          twoWheelerLimit: volume2W.value, 
          fourWheelerLimit: volume4W.value 
        },
      });
    }

    return violations;
  }

  private async checkSLAManagementConsistency(configurations: SystemConfiguration[]): Promise<ConsistencyViolation[]> {
    const violations: ConsistencyViolation[] = [];
    const slaConfigs = configurations.filter(c => c.category === 'SLA_MANAGEMENT');

    // Check required configurations
    const requiredKeys = ['DEFAULT_SLA_HOURS', 'SLA_RISK_THRESHOLD_PERCENT'];
    for (const key of requiredKeys) {
      const config = slaConfigs.find(c => c.key === key);
      if (!config) {
        violations.push({
          type: 'MISSING_DEPENDENCY',
          severity: 'ERROR',
          configurationId: '',
          configurationKey: key,
          message: `Required SLA management configuration missing: ${key}`,
          details: { category: 'SLA_MANAGEMENT', requiredKey: key },
        });
      }
    }

    // Cross-check with decision engine SLA buffer
    const decisionConfigs = configurations.filter(c => c.category === 'DECISION_ENGINE');
    const slaBuffer = decisionConfigs.find(c => c.key === 'SLA_SAFETY_BUFFER_MINUTES');
    const defaultSLA = slaConfigs.find(c => c.key === 'DEFAULT_SLA_HOURS');

    if (slaBuffer && defaultSLA) {
      const bufferHours = slaBuffer.value / 60;
      const slaHours = defaultSLA.value;
      
      if (bufferHours > slaHours * 0.5) {
        violations.push({
          type: 'INVALID_RELATIONSHIP',
          severity: 'WARNING',
          configurationId: slaBuffer.id,
          configurationKey: slaBuffer.key,
          message: 'SLA safety buffer is more than 50% of default SLA time',
          details: { 
            bufferHours, 
            slaHours, 
            bufferPercentage: (bufferHours / slaHours) * 100 
          },
        });
      }
    }

    return violations;
  }

  private async checkNotificationConsistency(configurations: SystemConfiguration[]): Promise<ConsistencyViolation[]> {
    const violations: ConsistencyViolation[] = [];
    const notificationConfigs = configurations.filter(c => c.category === 'NOTIFICATION');

    // Check timeout vs retry relationship
    const timeout = notificationConfigs.find(c => c.key === 'NOTIFICATION_TIMEOUT_SECONDS');
    const retries = notificationConfigs.find(c => c.key === 'NOTIFICATION_RETRY_ATTEMPTS');

    if (timeout && retries) {
      const totalTime = timeout.value * (retries.value + 1); // Initial attempt + retries
      if (totalTime > 300) { // 5 minutes
        violations.push({
          type: 'BUSINESS_RULE_VIOLATION',
          severity: 'WARNING',
          configurationId: timeout.id,
          configurationKey: timeout.key,
          message: 'Total notification time (timeout × retries) exceeds 5 minutes',
          details: { 
            timeout: timeout.value, 
            retries: retries.value, 
            totalTime 
          },
        });
      }
    }

    return violations;
  }

  private async checkBlockchainConsistency(configurations: SystemConfiguration[]): Promise<ConsistencyViolation[]> {
    const violations: ConsistencyViolation[] = [];
    const blockchainConfigs = configurations.filter(c => c.category === 'BLOCKCHAIN');

    // Similar timeout vs retry checks for blockchain
    const timeout = blockchainConfigs.find(c => c.key === 'BLOCKCHAIN_TIMEOUT_SECONDS');
    const retries = blockchainConfigs.find(c => c.key === 'BLOCKCHAIN_RETRY_ATTEMPTS');

    if (timeout && retries) {
      const totalTime = timeout.value * (retries.value + 1);
      if (totalTime > 600) { // 10 minutes for blockchain
        violations.push({
          type: 'BUSINESS_RULE_VIOLATION',
          severity: 'WARNING',
          configurationId: timeout.id,
          configurationKey: timeout.key,
          message: 'Total blockchain operation time exceeds 10 minutes',
          details: { 
            timeout: timeout.value, 
            retries: retries.value, 
            totalTime 
          },
        });
      }
    }

    return violations;
  }

  private async checkCrossCategoryConsistency(configurations: SystemConfiguration[]): Promise<ConsistencyViolation[]> {
    const violations: ConsistencyViolation[] = [];

    // Check that critical configurations requiring approval are properly flagged
    const criticalConfigs = configurations.filter(c => 
      ['MIN_TRUST_SCORE', 'MAX_ROUTE_DEVIATION_KM', 'SLA_SAFETY_BUFFER_MINUTES'].includes(c.key)
    );

    for (const config of criticalConfigs) {
      if (!config.requiresApproval) {
        violations.push({
          type: 'BUSINESS_RULE_VIOLATION',
          severity: 'WARNING',
          configurationId: config.id,
          configurationKey: config.key,
          message: 'Critical configuration should require approval for changes',
          details: { configurationKey: config.key, category: config.category },
        });
      }
    }

    return violations;
  }

  // Individual configuration consistency checks (used when validating single configurations)
  private async checkSingleDecisionEngineConsistency(
    config: SystemConfiguration, 
    allConfigs: SystemConfiguration[]
  ): Promise<ConsistencyViolation[]> {
    return this.checkDecisionEngineConsistency([config, ...allConfigs.filter(c => c.id !== config.id)]);
  }

  private async checkSingleTrustScoreConsistency(
    config: SystemConfiguration, 
    allConfigs: SystemConfiguration[]
  ): Promise<ConsistencyViolation[]> {
    return this.checkTrustScoreConsistency([config, ...allConfigs.filter(c => c.id !== config.id)]);
  }

  private async checkSingleVehicleConstraintConsistency(
    config: SystemConfiguration, 
    allConfigs: SystemConfiguration[]
  ): Promise<ConsistencyViolation[]> {
    return this.checkVehicleConstraintConsistency([config, ...allConfigs.filter(c => c.id !== config.id)]);
  }

  private async checkSingleSLAManagementConsistency(
    config: SystemConfiguration, 
    allConfigs: SystemConfiguration[]
  ): Promise<ConsistencyViolation[]> {
    return this.checkSLAManagementConsistency([config, ...allConfigs.filter(c => c.id !== config.id)]);
  }

  private async checkSingleNotificationConsistency(
    config: SystemConfiguration, 
    allConfigs: SystemConfiguration[]
  ): Promise<ConsistencyViolation[]> {
    return this.checkNotificationConsistency([config, ...allConfigs.filter(c => c.id !== config.id)]);
  }

  private async checkSingleBlockchainConsistency(
    config: SystemConfiguration, 
    allConfigs: SystemConfiguration[]
  ): Promise<ConsistencyViolation[]> {
    return this.checkBlockchainConsistency([config, ...allConfigs.filter(c => c.id !== config.id)]);
  }
}