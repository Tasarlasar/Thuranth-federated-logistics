import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import {
  Vehicle,
  Parcel,
  RouteInfo,
  NotificationChannel,
} from '@thuranth/shared-types';
import { SLASafetyService, SLARiskAssessment, SLASafetyConfig } from './sla-safety.service';

export interface SLARiskMonitoringConfig extends SLASafetyConfig {
  monitoringIntervalMs: number;
  alertThresholds: {
    critical: number;
    high: number;
    medium: number;
    low: number;
  };
  escalationRules: {
    criticalEscalationMinutes: number;
    highRiskEscalationMinutes: number;
    maxEscalationAttempts: number;
  };
  historicalDataRetentionDays: number;
}

export interface SLAPerformanceMetrics {
  vehicleId: string;
  timeWindow: {
    start: Date;
    end: Date;
  };
  totalDeliveries: number;
  onTimeDeliveries: number;
  lateDeliveries: number;
  averageDelay: number;
  slaComplianceRate: number;
  riskEvents: SLARiskEvent[];
}

export interface SLARiskEvent {
  id: string;
  parcelId: string;
  vehicleId: string;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  detectedAt: Date;
  resolvedAt?: Date;
  actualOutcome: 'ON_TIME' | 'DELAYED' | 'FAILED';
  mitigationActions: string[];
  escalated: boolean;
}

export interface DispatcherAlert {
  id: string;
  type: 'SLA_RISK' | 'SLA_VIOLATION' | 'SYSTEM_ALERT';
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  title: string;
  message: string;
  data: any;
  targetDispatchers: string[];
  channels: NotificationChannel[];
  createdAt: Date;
  acknowledgedAt?: Date;
  resolvedAt?: Date;
}

export interface MitigationSuggestion {
  action: string;
  priority: number;
  estimatedImpact: number; // minutes saved
  feasibility: 'HIGH' | 'MEDIUM' | 'LOW';
  cost: 'LOW' | 'MEDIUM' | 'HIGH';
  description: string;
}

@Injectable()
export class SLARiskMonitoringService {
  private readonly logger = new Logger(SLARiskMonitoringService.name);
  private activeRiskAssessments = new Map<string, SLARiskAssessment>();
  private riskEventHistory: SLARiskEvent[] = [];
  private performanceMetrics = new Map<string, SLAPerformanceMetrics>();
  private alertHistory: DispatcherAlert[] = [];

  constructor(
    private slaSafetyService: SLASafetyService,
    private config: SLARiskMonitoringConfig
  ) {}

  /**
   * Starts real-time SLA risk monitoring
   * Implements Requirements 7.5, 7.6
   */
  async startRiskMonitoring(): Promise<void> {
    this.logger.log('Starting SLA risk monitoring service');
    
    // Initialize monitoring loop
    setInterval(
      () => this.performRiskMonitoringCycle(),
      this.config.monitoringIntervalMs
    );

    this.logger.log(`SLA risk monitoring started with ${this.config.monitoringIntervalMs}ms interval`);
  }

  /**
   * Monitors SLA risks for all active vehicles
   * Implements Requirements 7.5
   */
  async monitorActiveVehicles(vehicles: Vehicle[]): Promise<SLARiskAssessment[]> {
    this.logger.debug(`Monitoring SLA risks for ${vehicles.length} active vehicles`);

    const allRiskAssessments: SLARiskAssessment[] = [];

    try {
      for (const vehicle of vehicles) {
        if (vehicle.status === 'ACTIVE' && vehicle.assignedParcels.length > 0) {
          const riskAssessments = await this.monitorVehicleRisks(vehicle);
          allRiskAssessments.push(...riskAssessments);
        }
      }

      // Update active risk assessments
      this.updateActiveRiskAssessments(allRiskAssessments);

      // Check for new alerts
      await this.checkForAlerts(allRiskAssessments);

      this.logger.debug(
        `Risk monitoring completed. Total assessments: ${allRiskAssessments.length}, ` +
        `high risk: ${allRiskAssessments.filter(a => a.currentRisk >= this.config.alertThresholds.high).length}`
      );

      return allRiskAssessments;
    } catch (error) {
      this.logger.error(`Error during risk monitoring: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Monitors SLA risks for a specific vehicle
   */
  private async monitorVehicleRisks(vehicle: Vehicle): Promise<SLARiskAssessment[]> {
    try {
      // Get parcels assigned to this vehicle
      const parcels = await this.getVehicleParcels(vehicle);
      
      if (parcels.length === 0) {
        return [];
      }

      // Assess SLA risks
      const riskAssessments = await this.slaSafetyService.assessSLARisk(
        vehicle,
        parcels,
        vehicle.currentRoute
      );

      // Update risk events
      this.updateRiskEvents(riskAssessments);

      return riskAssessments;
    } catch (error) {
      this.logger.error(`Error monitoring vehicle ${vehicle.id}: ${error.message}`);
      return []; // Return empty array instead of throwing
    }
  }

  /**
   * Creates dispatcher alerts for high-risk situations
   * Implements Requirements 7.6
   */
  async createDispatcherAlert(
    riskAssessment: SLARiskAssessment,
    vehicle: Vehicle,
    parcel: Parcel
  ): Promise<DispatcherAlert> {
    const severity = this.mapRiskToSeverity(riskAssessment.currentRisk);
    const channels = this.getChannelsForSeverity(severity);

    const alert: DispatcherAlert = {
      id: this.generateAlertId(),
      type: 'SLA_RISK',
      severity,
      title: `${severity} SLA Risk - Vehicle ${vehicle.licensePlate}`,
      message: this.generateAlertMessage(riskAssessment, vehicle, parcel),
      data: {
        riskAssessment,
        vehicle: {
          id: vehicle.id,
          licensePlate: vehicle.licensePlate,
          type: vehicle.type,
          currentLocation: vehicle.currentLocation,
        },
        parcel: {
          id: parcel.id,
          trackingNumber: parcel.trackingNumber,
          slaDeadline: parcel.slaDeadline,
          priority: parcel.priority,
        },
        mitigationSuggestions: await this.generateMitigationSuggestions(riskAssessment, vehicle, parcel),
      },
      targetDispatchers: await this.getTargetDispatchers(vehicle, severity),
      channels,
      createdAt: new Date(),
    };

    // Store alert
    this.alertHistory.push(alert);

    this.logger.warn(
      `Created ${severity} SLA risk alert for parcel ${parcel.id} on vehicle ${vehicle.id}. ` +
      `Risk: ${(riskAssessment.currentRisk * 100).toFixed(1)}%, ` +
      `Time to violation: ${riskAssessment.timeToViolation.toFixed(1)} minutes`
    );

    return alert;
  }

  /**
   * Generates mitigation suggestions for SLA risks
   * Implements Requirements 7.6
   */
  async generateMitigationSuggestions(
    riskAssessment: SLARiskAssessment,
    vehicle: Vehicle,
    parcel: Parcel
  ): Promise<MitigationSuggestion[]> {
    const suggestions: MitigationSuggestion[] = [];

    // Route optimization suggestion
    if (riskAssessment.currentRisk >= this.config.alertThresholds.medium) {
      suggestions.push({
        action: 'OPTIMIZE_ROUTE',
        priority: 1,
        estimatedImpact: Math.min(15, riskAssessment.timeToViolation * 0.2),
        feasibility: 'HIGH',
        cost: 'LOW',
        description: 'Optimize current route to reduce travel time',
      });
    }

    // Vehicle reassignment suggestion
    if (riskAssessment.currentRisk >= this.config.alertThresholds.high) {
      suggestions.push({
        action: 'REASSIGN_VEHICLE',
        priority: 2,
        estimatedImpact: Math.min(30, riskAssessment.timeToViolation * 0.4),
        feasibility: 'MEDIUM',
        cost: 'MEDIUM',
        description: 'Reassign parcel to a faster or closer vehicle',
      });
    }

    // Emergency dispatch suggestion
    if (riskAssessment.currentRisk >= this.config.alertThresholds.critical) {
      suggestions.push({
        action: 'EMERGENCY_DISPATCH',
        priority: 3,
        estimatedImpact: Math.min(45, riskAssessment.timeToViolation * 0.6),
        feasibility: 'LOW',
        cost: 'HIGH',
        description: 'Dispatch emergency vehicle for immediate pickup and delivery',
      });
    }

    // Customer communication suggestion
    if (riskAssessment.timeToViolation < 60) {
      suggestions.push({
        action: 'NOTIFY_CUSTOMER',
        priority: 4,
        estimatedImpact: 0, // No time impact but important for customer satisfaction
        feasibility: 'HIGH',
        cost: 'LOW',
        description: 'Proactively notify customer about potential delay',
      });
    }

    // Sort by priority and estimated impact
    suggestions.sort((a, b) => {
      if (a.priority !== b.priority) {
        return a.priority - b.priority;
      }
      return b.estimatedImpact - a.estimatedImpact;
    });

    return suggestions;
  }

  /**
   * Tracks historical SLA performance
   * Implements Requirements 7.7
   */
  async trackSLAPerformance(
    vehicleId: string,
    timeWindow: { start: Date; end: Date }
  ): Promise<SLAPerformanceMetrics> {
    this.logger.debug(`Tracking SLA performance for vehicle ${vehicleId}`);

    try {
      // Get delivery history for the time window
      const deliveryHistory = await this.getDeliveryHistory(vehicleId, timeWindow);
      
      // Calculate performance metrics
      const totalDeliveries = deliveryHistory.length;
      const onTimeDeliveries = deliveryHistory.filter(d => d.deliveredOnTime).length;
      const lateDeliveries = totalDeliveries - onTimeDeliveries;
      
      const averageDelay = deliveryHistory
        .filter(d => !d.deliveredOnTime)
        .reduce((sum, d) => sum + d.delayMinutes, 0) / (lateDeliveries || 1);
      
      const slaComplianceRate = totalDeliveries > 0 ? (onTimeDeliveries / totalDeliveries) * 100 : 100;
      
      // Get risk events for this vehicle in the time window
      const riskEvents = this.riskEventHistory.filter(
        event => event.vehicleId === vehicleId &&
        event.detectedAt >= timeWindow.start &&
        event.detectedAt <= timeWindow.end
      );

      const metrics: SLAPerformanceMetrics = {
        vehicleId,
        timeWindow,
        totalDeliveries,
        onTimeDeliveries,
        lateDeliveries,
        averageDelay,
        slaComplianceRate,
        riskEvents,
      };

      // Store metrics
      this.performanceMetrics.set(`${vehicleId}_${timeWindow.start.getTime()}`, metrics);

      this.logger.debug(
        `SLA performance tracked for vehicle ${vehicleId}: ` +
        `${slaComplianceRate.toFixed(1)}% compliance rate, ` +
        `${riskEvents.length} risk events`
      );

      return metrics;
    } catch (error) {
      this.logger.error(`Error tracking SLA performance: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Gets SLA performance trends
   */
  async getSLAPerformanceTrends(
    vehicleId: string,
    days: number = 30
  ): Promise<SLAPerformanceMetrics[]> {
    const endDate = new Date();
    const startDate = new Date(endDate.getTime() - days * 24 * 60 * 60 * 1000);
    
    const trends: SLAPerformanceMetrics[] = [];
    
    // Generate daily metrics
    for (let i = 0; i < days; i++) {
      const dayStart = new Date(startDate.getTime() + i * 24 * 60 * 60 * 1000);
      const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);
      
      const metrics = await this.trackSLAPerformance(vehicleId, {
        start: dayStart,
        end: dayEnd,
      });
      
      trends.push(metrics);
    }
    
    return trends;
  }

  /**
   * Acknowledges a dispatcher alert
   */
  async acknowledgeAlert(alertId: string, dispatcherId: string): Promise<void> {
    const alert = this.alertHistory.find(a => a.id === alertId);
    if (alert) {
      alert.acknowledgedAt = new Date();
      this.logger.log(`Alert ${alertId} acknowledged by dispatcher ${dispatcherId}`);
    }
  }

  /**
   * Resolves a dispatcher alert
   */
  async resolveAlert(alertId: string, dispatcherId: string, resolution: string): Promise<void> {
    const alert = this.alertHistory.find(a => a.id === alertId);
    if (alert) {
      alert.resolvedAt = new Date();
      this.logger.log(`Alert ${alertId} resolved by dispatcher ${dispatcherId}: ${resolution}`);
    }
  }

  /**
   * Gets active alerts for a dispatcher
   */
  getActiveAlerts(dispatcherId: string): DispatcherAlert[] {
    return this.alertHistory.filter(
      alert => alert.targetDispatchers.includes(dispatcherId) && !alert.resolvedAt
    );
  }

  /**
   * Periodic risk monitoring cycle
   */
  @Cron(CronExpression.EVERY_5_MINUTES)
  private async performRiskMonitoringCycle(): Promise<void> {
    try {
      // Get all active vehicles (this would typically come from a vehicle service)
      const activeVehicles = await this.getActiveVehicles();
      
      if (activeVehicles.length > 0) {
        await this.monitorActiveVehicles(activeVehicles);
      }
    } catch (error) {
      this.logger.error(`Error in risk monitoring cycle: ${error.message}`, error.stack);
    }
  }

  /**
   * Cleanup old data
   */
  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  private async cleanupOldData(): Promise<void> {
    const cutoffDate = new Date(
      Date.now() - this.config.historicalDataRetentionDays * 24 * 60 * 60 * 1000
    );

    // Clean up old risk events
    this.riskEventHistory = this.riskEventHistory.filter(
      event => event.detectedAt > cutoffDate
    );

    // Clean up old alerts
    this.alertHistory = this.alertHistory.filter(
      alert => alert.createdAt > cutoffDate
    );

    // Clean up old performance metrics
    for (const [key, metrics] of this.performanceMetrics.entries()) {
      if (metrics.timeWindow.end < cutoffDate) {
        this.performanceMetrics.delete(key);
      }
    }

    this.logger.log(`Cleaned up historical data older than ${this.config.historicalDataRetentionDays} days`);
  }

  // Helper methods
  private updateActiveRiskAssessments(assessments: SLARiskAssessment[]): void {
    // Clear old assessments
    this.activeRiskAssessments.clear();
    
    // Add new assessments
    assessments.forEach(assessment => {
      const key = `${assessment.vehicleId}_${assessment.parcelId}`;
      this.activeRiskAssessments.set(key, assessment);
    });
  }

  private updateRiskEvents(assessments: SLARiskAssessment[]): void {
    assessments.forEach(assessment => {
      const existingEvent = this.riskEventHistory.find(
        event => event.parcelId === assessment.parcelId && 
        event.vehicleId === assessment.vehicleId && 
        !event.resolvedAt
      );

      if (!existingEvent && assessment.currentRisk >= this.config.alertThresholds.medium) {
        // Create new risk event
        const riskEvent: SLARiskEvent = {
          id: this.generateEventId(),
          parcelId: assessment.parcelId,
          vehicleId: assessment.vehicleId,
          riskLevel: this.mapRiskToLevel(assessment.currentRisk),
          detectedAt: new Date(),
          actualOutcome: 'ON_TIME', // Will be updated when delivery completes
          mitigationActions: assessment.mitigationSuggestions,
          escalated: assessment.requiresImmediateAction,
        };

        this.riskEventHistory.push(riskEvent);
      }
    });
  }

  private async checkForAlerts(assessments: SLARiskAssessment[]): Promise<void> {
    for (const assessment of assessments) {
      if (assessment.requiresImmediateAction) {
        // Check if we already have an active alert for this parcel
        const existingAlert = this.alertHistory.find(
          alert => alert.data?.riskAssessment?.parcelId === assessment.parcelId &&
          !alert.resolvedAt
        );

        if (!existingAlert) {
          // Create new alert (would typically send to notification service)
          const vehicle = await this.getVehicleById(assessment.vehicleId);
          const parcel = await this.getParcelById(assessment.parcelId);
          
          if (vehicle && parcel) {
            await this.createDispatcherAlert(assessment, vehicle, parcel);
          }
        }
      }
    }
  }

  private mapRiskToSeverity(riskScore: number): 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' {
    if (riskScore >= this.config.alertThresholds.critical) return 'CRITICAL';
    if (riskScore >= this.config.alertThresholds.high) return 'HIGH';
    if (riskScore >= this.config.alertThresholds.medium) return 'MEDIUM';
    return 'LOW';
  }

  private mapRiskToLevel(riskScore: number): 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' {
    return this.mapRiskToSeverity(riskScore);
  }

  private getChannelsForSeverity(severity: string): NotificationChannel[] {
    switch (severity) {
      case 'CRITICAL':
        return ['PUSH', 'SMS', 'WEBSOCKET', 'IN_APP'];
      case 'HIGH':
        return ['PUSH', 'WEBSOCKET', 'IN_APP'];
      case 'MEDIUM':
        return ['WEBSOCKET', 'IN_APP'];
      default:
        return ['IN_APP'];
    }
  }

  private generateAlertMessage(
    riskAssessment: SLARiskAssessment,
    vehicle: Vehicle,
    parcel: Parcel
  ): string {
    const riskPercentage = (riskAssessment.currentRisk * 100).toFixed(1);
    const timeToViolation = riskAssessment.timeToViolation.toFixed(1);
    
    return `Parcel ${parcel.trackingNumber} on vehicle ${vehicle.licensePlate} ` +
           `has ${riskPercentage}% SLA violation risk. ` +
           `Estimated time to violation: ${timeToViolation} minutes. ` +
           `Immediate action may be required.`;
  }

  private generateAlertId(): string {
    return `alert_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private generateEventId(): string {
    return `event_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  // These methods would typically interact with actual data services
  private async getActiveVehicles(): Promise<Vehicle[]> {
    // TODO: Implement actual vehicle service integration
    return [];
  }

  private async getVehicleParcels(vehicle: Vehicle): Promise<Parcel[]> {
    // TODO: Implement actual parcel service integration
    return [];
  }

  private async getVehicleById(vehicleId: string): Promise<Vehicle | null> {
    // TODO: Implement actual vehicle service integration
    return null;
  }

  private async getParcelById(parcelId: string): Promise<Parcel | null> {
    // TODO: Implement actual parcel service integration
    return null;
  }

  private async getTargetDispatchers(vehicle: Vehicle, severity: string): Promise<string[]> {
    // TODO: Implement actual dispatcher assignment logic
    return [];
  }

  private async getDeliveryHistory(
    vehicleId: string,
    timeWindow: { start: Date; end: Date }
  ): Promise<Array<{ deliveredOnTime: boolean; delayMinutes: number }>> {
    // TODO: Implement actual delivery history service integration
    return [];
  }
}