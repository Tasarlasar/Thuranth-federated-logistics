import { Injectable, Logger } from '@nestjs/common';
import { AuditRepository } from '../../../packages/database/src';
import { 
  ComplianceViolation, 
  ViolationType, 
  ViolationSeverity, 
  AuditLog,
  AuditAction 
} from '../../../packages/shared-types/src';

export interface ComplianceRule {
  id: string;
  name: string;
  description: string;
  violationType: ViolationType;
  severity: ViolationSeverity;
  condition: (auditLog: AuditLog) => boolean;
  enabled: boolean;
}

@Injectable()
export class ComplianceService {
  private readonly logger = new Logger(ComplianceService.name);
  private readonly complianceRules: ComplianceRule[] = [];

  constructor(private readonly auditRepository: AuditRepository) {
    this.initializeDefaultRules();
  }

  async checkCompliance(auditLog: AuditLog): Promise<ComplianceViolation[]> {
    const violations: ComplianceViolation[] = [];

    for (const rule of this.complianceRules) {
      if (!rule.enabled) continue;

      try {
        if (rule.condition(auditLog)) {
          const violation = await this.auditRepository.createComplianceViolation({
            type: rule.violationType,
            severity: rule.severity,
            description: `${rule.name}: ${rule.description}`,
            auditLogId: auditLog.id,
            auditLog,
          });

          violations.push(violation);

          this.logger.warn(`Compliance violation detected: ${rule.name}`, {
            violationId: violation.id,
            auditLogId: auditLog.id,
            ruleId: rule.id,
            severity: rule.severity,
          });
        }
      } catch (error) {
        this.logger.error(`Error checking compliance rule ${rule.id}`, error);
      }
    }

    return violations;
  }

  async getViolations(filters?: {
    type?: ViolationType[];
    severity?: ViolationSeverity[];
    resolved?: boolean;
    dateRange?: { start: Date; end: Date };
  }): Promise<ComplianceViolation[]> {
    return this.auditRepository.findComplianceViolations(filters);
  }

  async resolveViolation(
    violationId: string,
    resolution: string,
    resolvedBy: string
  ): Promise<ComplianceViolation | null> {
    const violation = await this.auditRepository.resolveComplianceViolation(
      violationId,
      resolution,
      resolvedBy
    );

    if (violation) {
      this.logger.log(`Compliance violation resolved`, {
        violationId,
        resolvedBy,
        resolution,
      });
    }

    return violation;
  }

  addComplianceRule(rule: ComplianceRule): void {
    const existingIndex = this.complianceRules.findIndex(r => r.id === rule.id);
    if (existingIndex >= 0) {
      this.complianceRules[existingIndex] = rule;
    } else {
      this.complianceRules.push(rule);
    }

    this.logger.log(`Compliance rule ${rule.enabled ? 'added' : 'updated'}: ${rule.name}`);
  }

  removeComplianceRule(ruleId: string): boolean {
    const index = this.complianceRules.findIndex(r => r.id === ruleId);
    if (index >= 0) {
      this.complianceRules.splice(index, 1);
      this.logger.log(`Compliance rule removed: ${ruleId}`);
      return true;
    }
    return false;
  }

  getComplianceRules(): ComplianceRule[] {
    return [...this.complianceRules];
  }

  private initializeDefaultRules(): void {
    // Rule 1: Unauthorized access attempts
    this.addComplianceRule({
      id: 'unauthorized-access',
      name: 'Unauthorized Access Detection',
      description: 'Detects failed login attempts or access to restricted resources',
      violationType: 'UNAUTHORIZED_ACCESS',
      severity: 'HIGH',
      enabled: true,
      condition: (auditLog: AuditLog) => {
        return auditLog.action === 'LOGIN' && 
               auditLog.details.metadata?.success === false;
      },
    });

    // Rule 2: Suspicious data modifications
    this.addComplianceRule({
      id: 'suspicious-data-modification',
      name: 'Suspicious Data Modification',
      description: 'Detects unusual data modification patterns',
      violationType: 'DATA_MODIFICATION',
      severity: 'MEDIUM',
      enabled: true,
      condition: (auditLog: AuditLog) => {
        if (auditLog.action !== 'UPDATE') return false;
        
        // Check for bulk modifications
        const changeCount = auditLog.details.metadata?.changeSet?.changeCount || 0;
        return changeCount > 10;
      },
    });

    // Rule 3: Override without justification
    this.addComplianceRule({
      id: 'override-no-justification',
      name: 'Override Without Justification',
      description: 'Detects constraint overrides without proper justification',
      violationType: 'POLICY_BREACH',
      severity: 'HIGH',
      enabled: true,
      condition: (auditLog: AuditLog) => {
        return auditLog.action === 'OVERRIDE' && 
               (!auditLog.details.reason || auditLog.details.reason.trim().length < 10);
      },
    });

    // Rule 4: Off-hours critical actions
    this.addComplianceRule({
      id: 'off-hours-critical-actions',
      name: 'Off-Hours Critical Actions',
      description: 'Detects critical actions performed outside business hours',
      violationType: 'SECURITY_INCIDENT',
      severity: 'MEDIUM',
      enabled: true,
      condition: (auditLog: AuditLog) => {
        const hour = auditLog.timestamp.getHours();
        const isOffHours = hour < 6 || hour > 22;
        const isCriticalAction = ['DELETE', 'OVERRIDE', 'CONFIGURATION_CHANGE'].includes(auditLog.action);
        
        return isOffHours && isCriticalAction;
      },
    });

    // Rule 5: Rapid successive actions
    this.addComplianceRule({
      id: 'rapid-successive-actions',
      name: 'Rapid Successive Actions',
      description: 'Detects unusually rapid successive actions from same user',
      violationType: 'SECURITY_INCIDENT',
      severity: 'LOW',
      enabled: true,
      condition: (auditLog: AuditLog) => {
        // This would need additional context about recent actions
        // For now, we'll implement a simple check
        return auditLog.details.metadata?.rapidAction === true;
      },
    });

    // Rule 6: SLA violation risk
    this.addComplianceRule({
      id: 'sla-violation-risk',
      name: 'SLA Violation Risk',
      description: 'Detects decisions that may lead to SLA violations',
      violationType: 'SLA_VIOLATION',
      severity: 'HIGH',
      enabled: true,
      condition: (auditLog: AuditLog) => {
        if (auditLog.resource !== 'consolidation_decision') return false;
        
        const constraints = auditLog.details.metadata?.constraints;
        return constraints?.slaCheck?.riskLevel === 'HIGH';
      },
    });

    this.logger.log(`Initialized ${this.complianceRules.length} default compliance rules`);
  }
}