export interface BlockchainEvent {
  eventType: BlockchainEventType;
  entityId: string;
  timestamp: Date;
  data: Record<string, any>;
  signature: string;
  witnesses?: string[];
  blockNumber?: number;
  transactionHash?: string;
}

export type BlockchainEventType =
  | 'CUSTODY_TRANSFER'
  | 'CONSOLIDATION_DECISION'
  | 'TRUST_SCORE_UPDATE'
  | 'SLA_VIOLATION'
  | 'CONFIGURATION_CHANGE';

export interface CustodyTransferEvent extends BlockchainEvent {
  eventType: 'CUSTODY_TRANSFER';
  data: {
    parcelId: string;
    fromEntity: string;
    toEntity: string;
    location: {
      latitude: number;
      longitude: number;
    };
    transferType: string;
    proof?: string;
  };
}

export interface ConsolidationDecisionEvent extends BlockchainEvent {
  eventType: 'CONSOLIDATION_DECISION';
  data: {
    decisionId: string;
    parcelId: string;
    vehicleId: string;
    decision: string;
    constraints: Record<string, any>;
    approver: string;
    confidenceScore: number;
  };
}

export interface BlockchainQuery {
  eventType?: BlockchainEventType;
  entityId?: string;
  dateRange?: {
    start: Date;
    end: Date;
  };
  limit?: number;
  offset?: number;
}

export interface BlockchainAuditTrail {
  events: BlockchainEvent[];
  totalCount: number;
  verified: boolean;
  integrityHash: string;
}
