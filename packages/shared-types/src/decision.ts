import { DecisionType, CostSavings, RiskProfile } from './common';

export interface ConsolidationRequest {
  parcelId: string;
  requestedBy: string;
  priority: number;
  maxDeviationKm?: number;
  maxDeviationMinutes?: number;
  requiredBy?: Date;
}

export interface ConsolidationDecision {
  id: string;
  requestId: string;
  parcelId: string;
  vehicleId: string | null;
  decision: DecisionType;
  confidenceScore: number;
  constraintAnalysis: ConstraintAnalysis;
  estimatedSavings?: CostSavings;
  riskAssessment: RiskProfile;
  shadowMode: boolean;
  createdAt: Date;
  approvedAt?: Date;
  executedAt?: Date;
}

export interface ConstraintAnalysis {
  capacityCheck: ConstraintResult;
  slaCheck: ConstraintResult;
  deviationCheck: ConstraintResult;
  trustScoreCheck: ConstraintResult;
  overallResult: 'PASS' | 'FAIL';
}

export interface ConstraintResult {
  constraint: string;
  status: 'PASS' | 'FAIL' | 'WARNING';
  value: number;
  threshold: number;
  message: string;
}

export interface ConsolidationDecisionRecord {
  id: string;
  parcelId: string;
  vehicleId: string | null;
  requestedBy: string;
  approvedBy: string | null;
  decision: DecisionType;
  constraintAnalysis: ConstraintAnalysis;
  confidenceScore: number;
  overrideReason: string | null;
  shadowMode: boolean;
  executedAt: Date | null;
  createdAt: Date;
}

export interface DecisionSearchFilters {
  decision?: DecisionType[];
  dateRange?: {
    start: Date;
    end: Date;
  };
  parcelId?: string;
  vehicleId?: string;
  requestedBy?: string;
  approvedBy?: string;
  shadowMode?: boolean;
}
