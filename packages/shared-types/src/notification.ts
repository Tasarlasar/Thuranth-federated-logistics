export interface Notification {
  id: string;
  recipientId: string;
  type: NotificationType;
  channel: NotificationChannel[];
  title: string;
  message: string;
  data?: Record<string, any>;
  priority: NotificationPriority;
  status: NotificationStatus;
  scheduledAt?: Date;
  sentAt?: Date;
  readAt?: Date;
  createdAt: Date;
}

export type NotificationType =
  | 'CONSOLIDATION_REQUEST'
  | 'CONSOLIDATION_APPROVED'
  | 'CONSOLIDATION_REJECTED'
  | 'ROUTE_UPDATE'
  | 'SLA_RISK_ALERT'
  | 'TRUST_SCORE_CHANGE'
  | 'SYSTEM_ALERT'
  | 'CUSTODY_TRANSFER';

export type NotificationChannel =
  | 'PUSH'
  | 'SMS'
  | 'EMAIL'
  | 'IN_APP'
  | 'WEBSOCKET';

export type NotificationPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export type NotificationStatus =
  | 'PENDING'
  | 'SENT'
  | 'DELIVERED'
  | 'READ'
  | 'FAILED';

export interface NotificationTemplate {
  id: string;
  type: NotificationType;
  channel: NotificationChannel;
  template: string;
  variables: string[];
  isActive: boolean;
}

export interface NotificationPreferences {
  userId: string;
  preferences: {
    [key in NotificationType]: {
      enabled: boolean;
      channels: NotificationChannel[];
      priority: NotificationPriority;
    };
  };
}
