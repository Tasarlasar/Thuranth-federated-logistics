export interface TrustScoreRecord {
  id: string;
  partnerId: string;
  score: number; // 0-100 scale
  components: TrustScoreComponents;
  calculatedAt: Date;
  validUntil: Date;
  evidence: PerformanceEvidence[];
}

export interface TrustScoreComponents {
  deliveryPerformance: number; // 40% weight
  reliability: number; // 30% weight
  quality: number; // 20% weight
  responsiveness: number; // 10% weight
}

export interface PerformanceEvidence {
  id: string;
  type: EvidenceType;
  value: number;
  weight: number;
  timestamp: Date;
  description: string;
  source: string;
}

export type EvidenceType =
  | 'ON_TIME_DELIVERY'
  | 'SLA_COMPLIANCE'
  | 'ACCEPTANCE_RATE'
  | 'COMPLETION_RATE'
  | 'CUSTOMER_FEEDBACK'
  | 'DAMAGE_RATE'
  | 'RESPONSE_TIME'
  | 'COMMUNICATION_QUALITY';

export interface TrustScoreUpdate {
  partnerId: string;
  evidenceType: EvidenceType;
  value: number;
  timestamp: Date;
  source: string;
  description?: string;
}

export interface TrustScoreHistory {
  partnerId: string;
  scores: TrustScoreSnapshot[];
  trend: 'IMPROVING' | 'DECLINING' | 'STABLE';
  averageScore: number;
  period: {
    start: Date;
    end: Date;
  };
}

export interface TrustScoreSnapshot {
  score: number;
  components: TrustScoreComponents;
  timestamp: Date;
}
