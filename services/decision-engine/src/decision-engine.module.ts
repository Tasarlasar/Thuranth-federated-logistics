import { Module, MiddlewareConsumer, NestModule } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { DecisionEngineService, DecisionEngineConfig } from './services/decision-engine.service';
import { CapacityTrackingService } from './services/capacity-tracking.service';
import { SLASafetyService, SLASafetyConfig } from './services/sla-safety.service';
import { SLARiskMonitoringService, SLARiskMonitoringConfig } from './services/sla-risk-monitoring.service';
import { DecisionEngineController } from './controllers/decision-engine.controller';
import { CapacityTrackingController } from './controllers/capacity-tracking.controller';
import { SLAManagementController } from './controllers/sla-management.controller';
import { HealthController } from './controllers/health.controller';
import { MetricsController } from './controllers/metrics.controller';
import { createMetricsMiddleware } from '@thuranth/shared-utils';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env'],
    }),
    ScheduleModule.forRoot(),
  ],
  controllers: [
    DecisionEngineController, 
    CapacityTrackingController, 
    SLAManagementController,
    HealthController,
    MetricsController,
  ],
  providers: [
    CapacityTrackingService,
    {
      provide: SLASafetyService,
      useFactory: (configService: ConfigService): SLASafetyService => {
        const config: SLASafetyConfig = {
          safetyMarginMinutes: configService.get<number>('SLA_SAFETY_MARGIN_MINUTES', 30),
          maxSLARiskThreshold: configService.get<number>('MAX_SLA_RISK_THRESHOLD', 0.3),
          averageSpeedKmh: configService.get<number>('AVERAGE_SPEED_KMH', 25),
          useVehicleTypeProfiles: configService.get<boolean>('USE_VEHICLE_TYPE_PROFILES', true),
          riskMonitoringIntervalMs: configService.get<number>('RISK_MONITORING_INTERVAL_MS', 60000),
          criticalRiskThreshold: configService.get<number>('CRITICAL_RISK_THRESHOLD', 0.8),
          highRiskThreshold: configService.get<number>('HIGH_RISK_THRESHOLD', 0.6),
          mediumRiskThreshold: configService.get<number>('MEDIUM_RISK_THRESHOLD', 0.4),
        };
        return new SLASafetyService(config);
      },
      inject: [ConfigService],
    },
    {
      provide: SLARiskMonitoringService,
      useFactory: (configService: ConfigService, slaSafetyService: SLASafetyService): SLARiskMonitoringService => {
        const config: SLARiskMonitoringConfig = {
          safetyMarginMinutes: configService.get<number>('SLA_SAFETY_MARGIN_MINUTES', 30),
          maxSLARiskThreshold: configService.get<number>('MAX_SLA_RISK_THRESHOLD', 0.3),
          averageSpeedKmh: configService.get<number>('AVERAGE_SPEED_KMH', 25),
          useVehicleTypeProfiles: configService.get<boolean>('USE_VEHICLE_TYPE_PROFILES', true),
          riskMonitoringIntervalMs: configService.get<number>('RISK_MONITORING_INTERVAL_MS', 60000),
          criticalRiskThreshold: configService.get<number>('CRITICAL_RISK_THRESHOLD', 0.8),
          highRiskThreshold: configService.get<number>('HIGH_RISK_THRESHOLD', 0.6),
          mediumRiskThreshold: configService.get<number>('MEDIUM_RISK_THRESHOLD', 0.4),
          monitoringIntervalMs: configService.get<number>('MONITORING_INTERVAL_MS', 300000), // 5 minutes
          alertThresholds: {
            critical: configService.get<number>('ALERT_THRESHOLD_CRITICAL', 0.8),
            high: configService.get<number>('ALERT_THRESHOLD_HIGH', 0.6),
            medium: configService.get<number>('ALERT_THRESHOLD_MEDIUM', 0.4),
            low: configService.get<number>('ALERT_THRESHOLD_LOW', 0.2),
          },
          escalationRules: {
            criticalEscalationMinutes: configService.get<number>('CRITICAL_ESCALATION_MINUTES', 5),
            highRiskEscalationMinutes: configService.get<number>('HIGH_RISK_ESCALATION_MINUTES', 15),
            maxEscalationAttempts: configService.get<number>('MAX_ESCALATION_ATTEMPTS', 3),
          },
          historicalDataRetentionDays: configService.get<number>('HISTORICAL_DATA_RETENTION_DAYS', 30),
        };
        return new SLARiskMonitoringService(slaSafetyService, config);
      },
      inject: [ConfigService, SLASafetyService],
    },
    {
      provide: DecisionEngineService,
      useFactory: (configService: ConfigService): DecisionEngineService => {
        const config: DecisionEngineConfig = {
          capacity: {
            capacityBuffer: configService.get<number>('CAPACITY_BUFFER', 0.1),
            twoWheelerMaxWeight: configService.get<number>('TWO_WHEELER_MAX_WEIGHT', 20),
            twoWheelerMaxVolume: configService.get<number>('TWO_WHEELER_MAX_VOLUME', 50000),
            fourWheelerMaxWeight: configService.get<number>('FOUR_WHEELER_MAX_WEIGHT', 500),
            fourWheelerMaxVolume: configService.get<number>('FOUR_WHEELER_MAX_VOLUME', 2000000),
            useVehicleTypeProfiles: configService.get<boolean>('USE_VEHICLE_TYPE_PROFILES', true),
          },
          sla: {
            safetyMarginMinutes: configService.get<number>('SLA_SAFETY_MARGIN_MINUTES', 30),
            maxSLARiskThreshold: configService.get<number>('MAX_SLA_RISK_THRESHOLD', 0.3),
            averageSpeedKmh: configService.get<number>('AVERAGE_SPEED_KMH', 25),
            useVehicleTypeProfiles: configService.get<boolean>('USE_VEHICLE_TYPE_PROFILES', true),
          },
          routeDeviation: {
            maxDeviationKm: configService.get<number>('MAX_DEVIATION_KM', 10),
            maxDeviationMinutes: configService.get<number>('MAX_DEVIATION_MINUTES', 30),
            twoWheelerMaxDeviationKm: configService.get<number>('TWO_WHEELER_MAX_DEVIATION_KM', 5),
            twoWheelerMaxDeviationMinutes: configService.get<number>('TWO_WHEELER_MAX_DEVIATION_MINUTES', 15),
            fourWheelerMaxDeviationKm: configService.get<number>('FOUR_WHEELER_MAX_DEVIATION_KM', 15),
            fourWheelerMaxDeviationMinutes: configService.get<number>('FOUR_WHEELER_MAX_DEVIATION_MINUTES', 45),
            googleMapsApiKey: configService.get<string>('GOOGLE_MAPS_API_KEY', ''),
            useVehicleTypeProfiles: configService.get<boolean>('USE_VEHICLE_TYPE_PROFILES', true),
          },
          trustScore: {
            minTrustScore: configService.get<number>('MIN_TRUST_SCORE', 60),
            twoWheelerMinTrustScore: configService.get<number>('TWO_WHEELER_MIN_TRUST_SCORE', 70),
            fourWheelerMinTrustScore: configService.get<number>('FOUR_WHEELER_MIN_TRUST_SCORE', 65),
            criticalParcelMinTrustScore: configService.get<number>('CRITICAL_PARCEL_MIN_TRUST_SCORE', 85),
            warningThreshold: configService.get<number>('TRUST_SCORE_WARNING_THRESHOLD', 10),
            useVehicleTypeProfiles: configService.get<boolean>('USE_VEHICLE_TYPE_PROFILES', true),
          },
          shadowMode: configService.get<boolean>('SHADOW_MODE', false),
          maxCandidateVehicles: configService.get<number>('MAX_CANDIDATE_VEHICLES', 50),
          confidenceScoreWeights: {
            capacity: configService.get<number>('CONFIDENCE_WEIGHT_CAPACITY', 0.3),
            sla: configService.get<number>('CONFIDENCE_WEIGHT_SLA', 0.4),
            routeDeviation: configService.get<number>('CONFIDENCE_WEIGHT_ROUTE', 0.2),
            trustScore: configService.get<number>('CONFIDENCE_WEIGHT_TRUST', 0.1),
          },
        };

        return new DecisionEngineService(config);
      },
      inject: [ConfigService],
    },
  ],
  exports: [DecisionEngineService, CapacityTrackingService, SLASafetyService, SLARiskMonitoringService],
})
export class DecisionEngineModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    const MetricsMiddleware = createMetricsMiddleware('decision-engine');
    consumer.apply(MetricsMiddleware).forRoutes('*');
  }
}