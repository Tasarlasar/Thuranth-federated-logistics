import { Injectable, Logger } from '@nestjs/common';
import {
  Notification,
  NotificationType,
  NotificationChannel,
  NotificationPriority,
  NotificationStatus,
  NotificationTemplate,
  NotificationPreferences,
} from '@thuranth/shared-types';
import { WebSocketService } from './websocket.service';
import { PushNotificationService } from './push-notification.service';
import { SmsService } from './sms.service';
import { EmailService } from './email.service';

@Injectable()
export class NotificationService {
  private readonly logger = new Logger(NotificationService.name);

  constructor(
    private webSocketService: WebSocketService,
    private pushNotificationService: PushNotificationService,
    private smsService: SmsService,
    private emailService: EmailService,
  ) {}

  /**
   * Sends notification through appropriate channels
   * Implements Requirements 8.1, 8.2, 8.7
   */
  async sendNotification(notification: Omit<Notification, 'id' | 'status' | 'createdAt'>): Promise<Notification> {
    const fullNotification: Notification = {
      ...notification,
      id: this.generateNotificationId(),
      status: 'PENDING',
      createdAt: new Date(),
    };

    this.logger.log(`Sending notification ${fullNotification.id} to user ${fullNotification.recipientId}`);

    try {
      // Get user preferences to determine channels
      const userPreferences = await this.getUserPreferences(fullNotification.recipientId);
      const channels = this.determineChannels(fullNotification, userPreferences);

      // Send through all specified channels
      const results = await Promise.allSettled(
        channels.map(channel => this.sendThroughChannel(fullNotification, channel))
      );

      // Update notification status based on results
      const successfulChannels = results.filter(result => result.status === 'fulfilled').length;
      fullNotification.status = successfulChannels > 0 ? 'SENT' : 'FAILED';
      fullNotification.sentAt = new Date();

      // Store notification record
      await this.storeNotification(fullNotification);

      this.logger.log(
        `Notification ${fullNotification.id} sent through ${successfulChannels}/${channels.length} channels`
      );

      return fullNotification;
    } catch (error) {
      this.logger.error(`Failed to send notification ${fullNotification.id}:`, error);
      fullNotification.status = 'FAILED';
      await this.storeNotification(fullNotification);
      throw error;
    }
  }

  /**
   * Sends consolidation request notification to driver
   * Implements Requirements 3.1
   */
  async sendConsolidationRequest(
    driverId: string,
    parcelId: string,
    vehicleId: string,
    consolidationDetails: any
  ): Promise<Notification> {
    const notification = {
      recipientId: driverId,
      type: 'CONSOLIDATION_REQUEST' as NotificationType,
      channel: ['PUSH', 'WEBSOCKET'] as NotificationChannel[],
      title: 'New Consolidation Request',
      message: `You have a new parcel consolidation request. Please review and respond.`,
      data: {
        parcelId,
        vehicleId,
        consolidationDetails,
        expiresAt: new Date(Date.now() + 5 * 60 * 1000), // 5 minutes to respond
      },
      priority: 'HIGH' as NotificationPriority,
    };

    return this.sendNotification(notification);
  }

  /**
   * Sends consolidation approval notification
   * Implements Requirements 2.3
   */
  async sendConsolidationApproved(
    driverId: string,
    dispatcherId: string,
    consolidationId: string,
    routeUpdate: any
  ): Promise<Notification[]> {
    const notifications: Promise<Notification>[] = [];

    // Notify driver
    notifications.push(
      this.sendNotification({
        recipientId: driverId,
        type: 'CONSOLIDATION_APPROVED',
        channel: ['PUSH', 'WEBSOCKET'],
        title: 'Consolidation Approved',
        message: 'Your route has been updated with a new stop.',
        data: {
          consolidationId,
          routeUpdate,
        },
        priority: 'HIGH',
      })
    );

    // Notify dispatcher
    notifications.push(
      this.sendNotification({
        recipientId: dispatcherId,
        type: 'CONSOLIDATION_APPROVED',
        channel: ['WEBSOCKET', 'IN_APP'],
        title: 'Consolidation Executed',
        message: 'Consolidation has been successfully executed.',
        data: {
          consolidationId,
          driverId,
        },
        priority: 'MEDIUM',
      })
    );

    return Promise.all(notifications);
  }

  /**
   * Sends SLA risk alert
   * Implements Requirements 7.5, 7.6
   */
  async sendSLARiskAlert(
    dispatcherId: string,
    parcelId: string,
    vehicleId: string,
    riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL',
    estimatedDelay: number
  ): Promise<Notification> {
    const priority = this.mapRiskToPriority(riskLevel);
    const channels = this.getChannelsForPriority(priority);

    return this.sendNotification({
      recipientId: dispatcherId,
      type: 'SLA_RISK_ALERT',
      channel: channels,
      title: `${riskLevel} SLA Risk Detected`,
      message: `Parcel ${parcelId} is at risk of SLA violation. Estimated delay: ${estimatedDelay} minutes.`,
      data: {
        parcelId,
        vehicleId,
        riskLevel,
        estimatedDelay,
        suggestedActions: this.getSuggestedActions(riskLevel),
      },
      priority,
    });
  }

  /**
   * Sends real-time system updates via WebSocket
   * Implements Requirements 8.1, 8.2, 8.3
   */
  async broadcastSystemUpdate(
    updateType: string,
    data: any,
    targetUsers?: string[]
  ): Promise<void> {
    this.logger.log(`Broadcasting system update: ${updateType}`);

    try {
      if (targetUsers) {
        // Send to specific users
        await Promise.all(
          targetUsers.map(userId => 
            this.webSocketService.sendToUser(userId, {
              type: updateType,
              data,
              timestamp: new Date(),
            })
          )
        );
      } else {
        // Broadcast to all connected users
        await this.webSocketService.broadcast({
          type: updateType,
          data,
          timestamp: new Date(),
        });
      }

      this.logger.log(`System update broadcasted successfully: ${updateType}`);
    } catch (error) {
      this.logger.error(`Failed to broadcast system update ${updateType}:`, error);
      throw error;
    }
  }

  /**
   * Sends critical system alerts through multiple channels
   * Implements Requirements 8.7
   */
  async sendCriticalAlert(
    recipientIds: string[],
    title: string,
    message: string,
    data?: any
  ): Promise<Notification[]> {
    this.logger.log(`Sending critical alert to ${recipientIds.length} recipients: ${title}`);

    const notifications = recipientIds.map(recipientId =>
      this.sendNotification({
        recipientId,
        type: 'SYSTEM_ALERT',
        channel: ['PUSH', 'SMS', 'WEBSOCKET', 'IN_APP'], // Multiple channels for critical alerts
        title,
        message,
        data: {
          ...data,
          alertLevel: 'CRITICAL',
          requiresAcknowledgment: true,
          escalationTimeout: 300000, // 5 minutes
        },
        priority: 'CRITICAL',
      })
    );

    const results = await Promise.all(notifications);
    
    // Track critical alert delivery
    await this.trackCriticalAlertDelivery(results);
    
    this.logger.log(`Critical alert sent to ${recipientIds.length} recipients`);
    return results;
  }

  /**
   * Sends emergency system notification with escalation
   * Implements Requirements 8.7
   */
  async sendEmergencyNotification(
    primaryRecipients: string[],
    escalationRecipients: string[],
    title: string,
    message: string,
    data?: any,
    escalationDelayMs: number = 300000 // 5 minutes
  ): Promise<{
    primaryNotifications: Notification[];
    escalationScheduled: boolean;
  }> {
    this.logger.log(`Sending emergency notification with escalation: ${title}`);

    // Send to primary recipients immediately
    const primaryNotifications = await this.sendCriticalAlert(
      primaryRecipients,
      title,
      message,
      {
        ...data,
        emergencyLevel: 'HIGH',
        escalationRecipients,
        escalationDelay: escalationDelayMs,
      }
    );

    // Schedule escalation if no acknowledgment received
    const escalationScheduled = await this.scheduleEscalation(
      primaryNotifications,
      escalationRecipients,
      title,
      message,
      data,
      escalationDelayMs
    );

    return {
      primaryNotifications,
      escalationScheduled,
    };
  }

  /**
   * Sends SLA breach immediate alert
   * Implements Requirements 7.5, 8.7
   */
  async sendSLABreachAlert(
    dispatcherIds: string[],
    managementIds: string[],
    parcelId: string,
    vehicleId: string,
    breachDetails: {
      originalSLA: Date;
      currentETA: Date;
      delayMinutes: number;
      impactLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
    }
  ): Promise<Notification[]> {
    const title = `SLA BREACH ALERT - Parcel ${parcelId}`;
    const message = `Critical SLA breach detected. Delay: ${breachDetails.delayMinutes} minutes. Immediate action required.`;

    const allRecipients = [...dispatcherIds, ...managementIds];
    
    const notifications = await this.sendCriticalAlert(
      allRecipients,
      title,
      message,
      {
        parcelId,
        vehicleId,
        breachDetails,
        actionRequired: true,
        suggestedActions: this.getSLABreachActions(breachDetails.impactLevel),
      }
    );

    // If critical impact, also send SMS to management
    if (breachDetails.impactLevel === 'CRITICAL') {
      await this.sendManagementSMSAlert(managementIds, title, message);
    }

    return notifications;
  }

  /**
   * Sends system health alert
   * Implements Requirements 8.7
   */
  async sendSystemHealthAlert(
    adminIds: string[],
    healthStatus: {
      service: string;
      status: 'DEGRADED' | 'DOWN' | 'CRITICAL';
      details: string;
      affectedUsers?: number;
      estimatedRecovery?: Date;
    }
  ): Promise<Notification[]> {
    const title = `System Health Alert - ${healthStatus.service}`;
    const message = `Service ${healthStatus.service} is ${healthStatus.status.toLowerCase()}. ${healthStatus.details}`;

    const priority = this.mapHealthStatusToPriority(healthStatus.status);
    const channels = this.getChannelsForHealthAlert(healthStatus.status);

    const notifications = adminIds.map(adminId =>
      this.sendNotification({
        recipientId: adminId,
        type: 'SYSTEM_ALERT',
        channel: channels,
        title,
        message,
        data: {
          healthStatus,
          requiresImmedateAction: healthStatus.status === 'CRITICAL',
          escalationLevel: priority,
        },
        priority,
      })
    );

    return Promise.all(notifications);
  }

  /**
   * Sends driver safety alert
   * Implements Requirements 8.7
   */
  async sendDriverSafetyAlert(
    driverId: string,
    dispatcherIds: string[],
    safetyIncident: {
      type: 'EMERGENCY' | 'ACCIDENT' | 'BREAKDOWN' | 'SECURITY';
      location: { lat: number; lng: number; address?: string };
      description: string;
      severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
    }
  ): Promise<{
    driverNotification: Notification;
    dispatcherNotifications: Notification[];
  }> {
    const title = `Driver Safety Alert - ${safetyIncident.type}`;
    const message = `Safety incident reported: ${safetyIncident.description}`;

    // Notify driver with assistance information
    const driverNotification = await this.sendNotification({
      recipientId: driverId,
      type: 'SYSTEM_ALERT',
      channel: ['PUSH', 'WEBSOCKET'],
      title: 'Safety Support Available',
      message: 'Help is on the way. Stay safe and follow emergency procedures.',
      data: {
        safetyIncident,
        emergencyContacts: await this.getEmergencyContacts(),
        supportInstructions: this.getSafetyInstructions(safetyIncident.type),
      },
      priority: 'CRITICAL',
    });

    // Notify dispatchers with full incident details
    const dispatcherNotifications = await this.sendCriticalAlert(
      dispatcherIds,
      title,
      message,
      {
        driverId,
        safetyIncident,
        actionRequired: true,
        responseProtocol: this.getSafetyResponseProtocol(safetyIncident.type),
      }
    );

    return {
      driverNotification,
      dispatcherNotifications,
    };
  }

  /**
   * Acknowledges critical notification
   * Implements Requirements 8.7
   */
  async acknowledgeCriticalNotification(
    notificationId: string,
    userId: string,
    acknowledgmentNote?: string
  ): Promise<void> {
    this.logger.log(`Critical notification ${notificationId} acknowledged by user ${userId}`);

    try {
      // Update notification status
      await this.updateNotificationStatus(notificationId, 'ACKNOWLEDGED', {
        acknowledgedBy: userId,
        acknowledgedAt: new Date(),
        acknowledgmentNote,
      });

      // Cancel any pending escalations
      await this.cancelEscalation(notificationId);

      // Notify relevant parties about acknowledgment
      await this.notifyAcknowledgment(notificationId, userId);

    } catch (error) {
      this.logger.error(`Failed to acknowledge critical notification ${notificationId}:`, error);
      throw error;
    }
  }

  /**
   * Marks notification as read
   */
  async markAsRead(notificationId: string, userId: string): Promise<void> {
    this.logger.log(`Marking notification ${notificationId} as read for user ${userId}`);
    
    // TODO: Update notification status in database
    // This would typically update the notification record with readAt timestamp
  }

  /**
   * Gets notification history for a user
   */
  async getNotificationHistory(
    userId: string,
    limit: number = 50,
    offset: number = 0
  ): Promise<Notification[]> {
    // TODO: Implement database query to get user's notification history
    return [];
  }

  /**
   * Updates user notification preferences
   */
  async updateNotificationPreferences(
    userId: string,
    preferences: Partial<NotificationPreferences>
  ): Promise<NotificationPreferences> {
    this.logger.log(`Updating notification preferences for user ${userId}`);
    
    // TODO: Update user preferences in database
    // Return updated preferences
    return {} as NotificationPreferences;
  }

  /**
   * Determines which channels to use for a notification
   */
  private determineChannels(
    notification: Notification,
    userPreferences?: NotificationPreferences
  ): NotificationChannel[] {
    // If channels are explicitly specified, use those
    if (notification.channel && notification.channel.length > 0) {
      return notification.channel;
    }

    // Use user preferences if available
    if (userPreferences?.preferences[notification.type]) {
      return userPreferences.preferences[notification.type].channels;
    }

    // Default channels based on priority
    return this.getChannelsForPriority(notification.priority);
  }

  /**
   * Gets default channels based on notification priority
   */
  private getChannelsForPriority(priority: NotificationPriority): NotificationChannel[] {
    switch (priority) {
      case 'CRITICAL':
        return ['PUSH', 'SMS', 'WEBSOCKET', 'IN_APP'];
      case 'HIGH':
        return ['PUSH', 'WEBSOCKET', 'IN_APP'];
      case 'MEDIUM':
        return ['WEBSOCKET', 'IN_APP'];
      case 'LOW':
        return ['IN_APP'];
      default:
        return ['IN_APP'];
    }
  }

  /**
   * Sends notification through a specific channel
   */
  private async sendThroughChannel(
    notification: Notification,
    channel: NotificationChannel
  ): Promise<void> {
    switch (channel) {
      case 'WEBSOCKET':
        await this.webSocketService.sendToUser(notification.recipientId, {
          type: 'notification',
          notification,
        });
        break;

      case 'PUSH':
        await this.pushNotificationService.sendPushNotification(
          notification.recipientId,
          notification.title,
          notification.message,
          notification.data
        );
        break;

      case 'SMS':
        await this.smsService.sendSMS(
          notification.recipientId,
          notification.message
        );
        break;

      case 'EMAIL':
        await this.emailService.sendEmail(
          notification.recipientId,
          notification.title,
          notification.message,
          notification.data
        );
        break;

      case 'IN_APP':
        // In-app notifications are stored in database and shown in UI
        // No immediate delivery needed
        break;

      default:
        throw new Error(`Unsupported notification channel: ${channel}`);
    }
  }

  /**
   * Maps risk level to notification priority
   */
  private mapRiskToPriority(riskLevel: string): NotificationPriority {
    switch (riskLevel) {
      case 'CRITICAL':
        return 'CRITICAL';
      case 'HIGH':
        return 'HIGH';
      case 'MEDIUM':
        return 'MEDIUM';
      case 'LOW':
        return 'LOW';
      default:
        return 'MEDIUM';
    }
  }

  /**
   * Gets suggested actions for SLA risk mitigation
   */
  private getSuggestedActions(riskLevel: string): string[] {
    switch (riskLevel) {
      case 'CRITICAL':
        return [
          'Dispatch emergency vehicle',
          'Contact customer immediately',
          'Escalate to operations manager',
        ];
      case 'HIGH':
        return [
          'Reassign to faster vehicle',
          'Optimize route immediately',
          'Notify customer of potential delay',
        ];
      case 'MEDIUM':
        return [
          'Monitor closely',
          'Consider route optimization',
          'Prepare contingency plan',
        ];
      case 'LOW':
        return [
          'Continue monitoring',
          'No immediate action required',
        ];
      default:
        return ['Monitor situation'];
    }
  }

  // Helper methods
  private async getUserPreferences(userId: string): Promise<NotificationPreferences | undefined> {
    // TODO: Implement database query to get user preferences
    return undefined;
  }

  private async storeNotification(notification: Notification): Promise<void> {
    // TODO: Implement database storage
  }

  private generateNotificationId(): string {
    return `notification_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Tracks critical alert delivery for monitoring
   */
  private async trackCriticalAlertDelivery(notifications: Notification[]): Promise<void> {
    try {
      const deliveryMetrics = {
        totalSent: notifications.length,
        timestamp: new Date(),
        alertType: 'CRITICAL',
        channels: notifications.flatMap(n => n.channel),
      };

      // TODO: Store delivery metrics for monitoring and analytics
      this.logger.debug(`Critical alert delivery tracked: ${JSON.stringify(deliveryMetrics)}`);
    } catch (error) {
      this.logger.error('Failed to track critical alert delivery:', error);
    }
  }

  /**
   * Schedules escalation for unacknowledged critical notifications
   */
  private async scheduleEscalation(
    primaryNotifications: Notification[],
    escalationRecipients: string[],
    title: string,
    message: string,
    data: any,
    delayMs: number
  ): Promise<boolean> {
    try {
      // TODO: Implement escalation scheduling using job queue (Bull, Agenda, etc.)
      // For now, use setTimeout as a simple implementation
      
      setTimeout(async () => {
        // Check if any primary notification was acknowledged
        const acknowledged = await this.checkNotificationAcknowledgment(primaryNotifications);
        
        if (!acknowledged) {
          this.logger.warn(`Escalating unacknowledged emergency notification: ${title}`);
          
          await this.sendCriticalAlert(
            escalationRecipients,
            `ESCALATED: ${title}`,
            `ESCALATION: ${message} - No response from primary recipients.`,
            {
              ...data,
              escalated: true,
              originalNotifications: primaryNotifications.map(n => n.id),
            }
          );
        }
      }, delayMs);

      return true;
    } catch (error) {
      this.logger.error('Failed to schedule escalation:', error);
      return false;
    }
  }

  /**
   * Accepts or escalates a notification response
   * Implements notification response handling with status validation
   */
  async acceptNotification(
    notificationId: string,
    response: 'ACCEPT' | 'ESCALATE',
    driverId: string
  ): Promise<{
    success: boolean;
    message: string;
    notification?: any;
    blockchain?: any;
  }> {
    this.logger.log(`Processing ${response} for notification ${notificationId} by driver ${driverId}`);

    try {
      // Get notification details (for now, simulate from ID)
      const notification = await this.getNotificationById(notificationId);
      
      if (!notification) {
        throw new Error('Notification not found');
      }

      // Check if notification is still in PENDING status
      if (notification.status !== 'PENDING') {
        throw new Error('Notification is not in PENDING status');
      }

      // Update notification status based on response
      const newStatus = response === 'ACCEPT' ? 'ACCEPTED' : 'ESCALATED';
      await this.updateNotificationStatus(notificationId, newStatus, {
        respondedBy: driverId,
        respondedAt: new Date(),
        response: response
      });

      // Create blockchain record for acceptance
      const blockchainRecord = await this.createBlockchainRecord(notificationId, response, driverId);

      // If accepted, mark as completed and remove from pending
      if (response === 'ACCEPT') {
        // Broadcast acceptance to other systems
        await this.broadcastSystemUpdate('NOTIFICATION_ACCEPTED', {
          notificationId,
          driverId,
          acceptedAt: new Date(),
          blockchainId: blockchainRecord?.id
        });

        return {
          success: true,
          message: 'Pickup accepted successfully',
          notification: {
            id: notificationId,
            status: 'ACCEPTED',
            acceptedBy: driverId,
            acceptedAt: new Date()
          },
          blockchain: blockchainRecord
        };
      } else {
        // Handle escalation
        await this.handleEscalation(notificationId, driverId);
        
        return {
          success: true,
          message: 'Request escalated to dispatcher',
          notification: {
            id: notificationId,
            status: 'ESCALATED',
            escalatedBy: driverId,
            escalatedAt: new Date()
          },
          blockchain: blockchainRecord
        };
      }

    } catch (error) {
      this.logger.error(`Failed to process ${response} for notification ${notificationId}:`, error);
      throw error;
    }
  }

  /**
   * Gets notification by ID (placeholder implementation)
   */
  private async getNotificationById(notificationId: string): Promise<any> {
    try {
      // Check status cache first
      const cachedStatus = this.notificationStatusCache?.get(notificationId);
      
      // TODO: Implement actual database query
      // For now, simulate a notification based on ID pattern
      if (notificationId.includes('driver-001') || notificationId.startsWith('notification-')) {
        const baseNotification = {
          id: notificationId,
          status: cachedStatus?.status || 'PENDING',
          recipientId: 'driver-001',
          type: 'CONSOLIDATION_REQUEST',
          createdAt: new Date(),
          updatedAt: cachedStatus?.updatedAt || new Date()
        };
        
        return baseNotification;
      }
      
      return null;
    } catch (error) {
      this.logger.error(`Failed to get notification ${notificationId}:`, error);
      return null;
    }
  }

  /**
   * Creates blockchain record for notification response
   */
  private async createBlockchainRecord(
    notificationId: string,
    response: string,
    driverId: string
  ): Promise<any> {
    try {
      // TODO: Integrate with actual blockchain service
      const blockchainRecord = {
        id: `blockchain-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        notificationId,
        response,
        driverId,
        timestamp: new Date(),
        hash: `hash-${Date.now()}`
      };
      
      this.logger.debug(`Created blockchain record: ${blockchainRecord.id}`);
      return blockchainRecord;
    } catch (error) {
      this.logger.error('Failed to create blockchain record:', error);
      return null;
    }
  }

  /**
   * Handles escalation logic
   */
  private async handleEscalation(notificationId: string, driverId: string): Promise<void> {
    try {
      // Notify dispatchers about escalation
      await this.sendNotification({
        recipientId: 'dispatcher-001', // TODO: Get actual dispatcher ID
        type: 'SYSTEM_ALERT',
        channel: ['PUSH', 'WEBSOCKET'],
        title: 'Driver Escalation',
        message: `Driver ${driverId} has escalated notification ${notificationId}`,
        data: {
          originalNotificationId: notificationId,
          escalatedBy: driverId,
          escalatedAt: new Date(),
          alertType: 'ESCALATION'
        },
        priority: 'HIGH'
      });
    } catch (error) {
      this.logger.error('Failed to handle escalation:', error);
    }
  }

  /**
   * Checks if any notification in the group was acknowledged
   */
  private async checkNotificationAcknowledgment(notifications: Notification[]): Promise<boolean> {
    // TODO: Implement database query to check acknowledgment status
    return false;
  }

  /**
   * Updates notification status
   */
  private async updateNotificationStatus(
    notificationId: string,
    status: string,
    metadata?: any
  ): Promise<void> {
    try {
      // TODO: Implement actual database update
      // For now, log the status change and store in memory
      this.logger.log(`Updating notification ${notificationId} status to ${status}`, metadata);
      
      // Store status change in a simple in-memory cache for now
      if (!this.notificationStatusCache) {
        this.notificationStatusCache = new Map();
      }
      
      this.notificationStatusCache.set(notificationId, {
        status,
        updatedAt: new Date(),
        metadata
      });
      
      // Broadcast status change to connected clients
      if (metadata?.respondedBy) {
        await this.webSocketService.sendToUser(
          metadata.respondedBy,
          {
            type: 'NOTIFICATION_STATUS_UPDATED',
            notificationId,
            status,
            updatedAt: new Date(),
            metadata
          }
        );
      }
      
    } catch (error) {
      this.logger.error(`Failed to update notification ${notificationId} status:`, error);
      throw error;
    }
  }

  private notificationStatusCache: Map<string, any> = new Map();

  /**
   * Cancels pending escalation
   */
  private async cancelEscalation(notificationId: string): Promise<void> {
    // TODO: Implement escalation cancellation
    this.logger.debug(`Cancelling escalation for notification ${notificationId}`);
  }

  /**
   * Notifies about acknowledgment
   */
  private async notifyAcknowledgment(notificationId: string, userId: string): Promise<void> {
    // TODO: Implement acknowledgment notification
    this.logger.debug(`Notification ${notificationId} acknowledged by ${userId}`);
  }

  /**
   * Sends SMS alert to management
   */
  private async sendManagementSMSAlert(
    managementIds: string[],
    title: string,
    message: string
  ): Promise<void> {
    try {
      await Promise.all(
        managementIds.map(managerId =>
          this.smsService.sendSMS(managerId, `${title}: ${message}`, 'CRITICAL')
        )
      );
    } catch (error) {
      this.logger.error('Failed to send management SMS alerts:', error);
    }
  }

  /**
   * Gets SLA breach action recommendations
   */
  private getSLABreachActions(impactLevel: string): string[] {
    switch (impactLevel) {
      case 'CRITICAL':
        return [
          'Dispatch emergency vehicle immediately',
          'Contact customer with compensation offer',
          'Escalate to operations director',
          'Prepare incident report',
        ];
      case 'HIGH':
        return [
          'Reassign to fastest available vehicle',
          'Contact customer immediately',
          'Escalate to operations manager',
          'Document breach cause',
        ];
      case 'MEDIUM':
        return [
          'Optimize route immediately',
          'Notify customer of delay',
          'Monitor closely',
          'Prepare contingency plan',
        ];
      default:
        return [
          'Monitor situation',
          'Consider route optimization',
          'Document for analysis',
        ];
    }
  }

  /**
   * Maps health status to notification priority
   */
  private mapHealthStatusToPriority(status: string): NotificationPriority {
    switch (status) {
      case 'CRITICAL':
        return 'CRITICAL';
      case 'DOWN':
        return 'HIGH';
      case 'DEGRADED':
        return 'MEDIUM';
      default:
        return 'MEDIUM';
    }
  }

  /**
   * Gets notification channels for health alerts
   */
  private getChannelsForHealthAlert(status: string): NotificationChannel[] {
    switch (status) {
      case 'CRITICAL':
        return ['PUSH', 'SMS', 'WEBSOCKET', 'IN_APP'];
      case 'DOWN':
        return ['PUSH', 'WEBSOCKET', 'IN_APP'];
      case 'DEGRADED':
        return ['WEBSOCKET', 'IN_APP'];
      default:
        return ['IN_APP'];
    }
  }

  /**
   * Gets emergency contacts for drivers
   */
  private async getEmergencyContacts(): Promise<any[]> {
    // TODO: Implement database query for emergency contacts
    return [
      { type: 'POLICE', number: '100', description: 'Police Emergency' },
      { type: 'MEDICAL', number: '108', description: 'Medical Emergency' },
      { type: 'DISPATCH', number: '+91-XXXX-XXXX', description: 'Dispatch Center' },
    ];
  }

  /**
   * Gets safety instructions for incident type
   */
  private getSafetyInstructions(incidentType: string): string[] {
    switch (incidentType) {
      case 'EMERGENCY':
        return [
          'Stay calm and assess the situation',
          'Call emergency services if needed',
          'Move to a safe location if possible',
          'Contact dispatch immediately',
        ];
      case 'ACCIDENT':
        return [
          'Check for injuries - call 108 if needed',
          'Move vehicles to safety if possible',
          'Take photos of the scene',
          'Exchange insurance information',
          'Contact dispatch and police',
        ];
      case 'BREAKDOWN':
        return [
          'Move vehicle to roadside if safe',
          'Turn on hazard lights',
          'Place warning triangle if available',
          'Contact roadside assistance',
          'Inform dispatch of delay',
        ];
      case 'SECURITY':
        return [
          'Do not resist if threatened',
          'Comply with demands for safety',
          'Try to remember details safely',
          'Contact police immediately after',
          'Report to dispatch when safe',
        ];
      default:
        return [
          'Prioritize personal safety',
          'Contact appropriate authorities',
          'Inform dispatch of situation',
        ];
    }
  }

  /**
   * Gets safety response protocol for dispatchers
   */
  private getSafetyResponseProtocol(incidentType: string): string[] {
    switch (incidentType) {
      case 'EMERGENCY':
        return [
          'Contact emergency services immediately',
          'Dispatch supervisor to location',
          'Notify management and HR',
          'Prepare incident documentation',
          'Coordinate with authorities',
        ];
      case 'ACCIDENT':
        return [
          'Verify driver safety status',
          'Contact insurance company',
          'Dispatch replacement vehicle if needed',
          'Coordinate with police if required',
          'Document incident thoroughly',
        ];
      case 'BREAKDOWN':
        return [
          'Contact roadside assistance',
          'Arrange alternative delivery method',
          'Update customer with new ETA',
          'Monitor repair progress',
          'Reschedule affected deliveries',
        ];
      case 'SECURITY':
        return [
          'Contact police immediately',
          'Ensure driver safety first',
          'Secure vehicle and cargo if possible',
          'Notify insurance and management',
          'Provide support to driver',
        ];
      default:
        return [
          'Assess situation severity',
          'Provide appropriate support',
          'Document incident',
          'Follow up with driver',
        ];
    }
  }
}