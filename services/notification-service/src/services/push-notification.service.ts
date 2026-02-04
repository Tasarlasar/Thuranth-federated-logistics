import { Injectable, Logger } from '@nestjs/common';

export interface PushNotificationPayload {
  title: string;
  body: string;
  data?: Record<string, any>;
  badge?: number;
  sound?: string;
  icon?: string;
  image?: string;
  clickAction?: string;
}

@Injectable()
export class PushNotificationService {
  private readonly logger = new Logger(PushNotificationService.name);

  constructor() {
    // TODO: Initialize Firebase Admin SDK or other push notification service
    this.initializePushService();
  }

  /**
   * Sends push notification to a specific user
   * Implements Requirements 8.3, 8.7
   */
  async sendPushNotification(
    userId: string,
    title: string,
    message: string,
    data?: Record<string, any>
  ): Promise<void> {
    this.logger.log(`Sending push notification to user ${userId}: ${title}`);

    try {
      // Get user's device tokens
      const deviceTokens = await this.getUserDeviceTokens(userId);

      if (deviceTokens.length === 0) {
        this.logger.warn(`No device tokens found for user ${userId}`);
        return;
      }

      // Determine notification priority and behavior
      const priority = this.determinePriority(data);
      const isCritical = priority === 'CRITICAL';

      // Prepare notification payload
      const payload: PushNotificationPayload = {
        title,
        body: message,
        data: {
          ...data,
          timestamp: new Date().toISOString(),
          userId,
          priority,
        },
        badge: 1,
        sound: isCritical ? 'critical_alert.wav' : 'default',
        icon: '/assets/icons/notification-icon.png',
        image: isCritical ? '/assets/icons/critical-alert.png' : undefined,
        clickAction: 'OPEN_APP',
      };

      // Send to all user devices with retry logic for critical notifications
      const results = await this.sendToAllDevices(deviceTokens, payload, isCritical);

      // Log results
      const successful = results.filter(result => result.status === 'fulfilled').length;
      const failed = results.filter(result => result.status === 'rejected').length;

      this.logger.log(
        `Push notification sent to user ${userId}: ${successful} successful, ${failed} failed`
      );

      // Clean up invalid tokens
      if (failed > 0) {
        await this.cleanupInvalidTokens(userId, deviceTokens, results);
      }

      // For critical notifications, verify delivery
      if (isCritical && successful === 0) {
        throw new Error(`Critical notification failed to deliver to user ${userId}`);
      }
    } catch (error) {
      this.logger.error(`Failed to send push notification to user ${userId}:`, error);
      throw error;
    }
  }

  /**
   * Sends critical push notification with enhanced delivery guarantees
   * Implements Requirements 8.7
   */
  async sendCriticalPushNotification(
    userId: string,
    title: string,
    message: string,
    data?: Record<string, any>
  ): Promise<{ delivered: boolean; deliveryAttempts: number }> {
    this.logger.log(`Sending critical push notification to user ${userId}: ${title}`);

    const maxRetries = 3;
    let deliveryAttempts = 0;
    let delivered = false;

    for (let attempt = 1; attempt <= maxRetries && !delivered; attempt++) {
      deliveryAttempts = attempt;
      
      try {
        await this.sendPushNotification(userId, title, message, {
          ...data,
          priority: 'CRITICAL',
          attempt,
          maxAttempts: maxRetries,
        });
        
        delivered = true;
        this.logger.log(`Critical notification delivered to user ${userId} on attempt ${attempt}`);
      } catch (error) {
        this.logger.warn(`Critical notification attempt ${attempt} failed for user ${userId}:`, error);
        
        if (attempt < maxRetries) {
          // Wait before retry (exponential backoff)
          const delay = Math.pow(2, attempt - 1) * 1000;
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }
    }

    if (!delivered) {
      this.logger.error(`Critical notification failed to deliver to user ${userId} after ${maxRetries} attempts`);
    }

    return { delivered, deliveryAttempts };
  }

  /**
   * Sends time-sensitive notification with expiration
   * Implements Requirements 8.3
   */
  async sendTimeSensitiveNotification(
    userId: string,
    title: string,
    message: string,
    expirationTime: Date,
    data?: Record<string, any>
  ): Promise<void> {
    const now = new Date();
    
    if (expirationTime <= now) {
      this.logger.warn(`Time-sensitive notification expired before sending to user ${userId}`);
      return;
    }

    const timeToExpiry = expirationTime.getTime() - now.getTime();
    
    await this.sendPushNotification(userId, title, message, {
      ...data,
      timeSensitive: true,
      expiresAt: expirationTime.toISOString(),
      timeToExpiry,
    });
  }
  async sendBulkPushNotifications(
    userIds: string[],
    title: string,
    message: string,
    data?: Record<string, any>
  ): Promise<{ successful: number; failed: number }> {
    this.logger.log(`Sending bulk push notifications to ${userIds.length} users`);

    const results = await Promise.allSettled(
      userIds.map(userId => this.sendPushNotification(userId, title, message, data))
    );

    const successful = results.filter(result => result.status === 'fulfilled').length;
    const failed = results.filter(result => result.status === 'rejected').length;

    this.logger.log(`Bulk push notifications completed: ${successful} successful, ${failed} failed`);

    return { successful, failed };
  }

  /**
   * Registers a device token for a user
   */
  async registerDeviceToken(userId: string, deviceToken: string, platform: 'ios' | 'android'): Promise<void> {
    this.logger.log(`Registering device token for user ${userId} (${platform})`);

    try {
      // Validate token format
      if (!this.isValidDeviceToken(deviceToken, platform)) {
        throw new Error('Invalid device token format');
      }

      // Store token in database
      await this.storeDeviceToken(userId, deviceToken, platform);

      this.logger.log(`Device token registered successfully for user ${userId}`);
    } catch (error) {
      this.logger.error(`Failed to register device token for user ${userId}:`, error);
      throw error;
    }
  }

  /**
   * Unregisters a device token for a user
   */
  async unregisterDeviceToken(userId: string, deviceToken: string): Promise<void> {
    this.logger.log(`Unregistering device token for user ${userId}`);

    try {
      await this.removeDeviceToken(userId, deviceToken);
      this.logger.log(`Device token unregistered successfully for user ${userId}`);
    } catch (error) {
      this.logger.error(`Failed to unregister device token for user ${userId}:`, error);
      throw error;
    }
  }

  /**
   * Gets notification delivery statistics
   */
  async getDeliveryStats(userId?: string): Promise<{
    sent: number;
    delivered: number;
    failed: number;
    clickRate: number;
  }> {
    // TODO: Implement statistics collection from push notification service
    return {
      sent: 0,
      delivered: 0,
      failed: 0,
      clickRate: 0,
    };
  }

  /**
   * Initializes push notification service
   */
  private initializePushService(): void {
    // TODO: Initialize Firebase Admin SDK
    // const admin = require('firebase-admin');
    // const serviceAccount = require('./path/to/service-account-key.json');
    // 
    // admin.initializeApp({
    //   credential: admin.credential.cert(serviceAccount),
    // });

    this.logger.log('Push notification service initialized');
  }

  /**
   * Sends notification to a specific device
   */
  private async sendToDevice(deviceToken: string, payload: PushNotificationPayload): Promise<void> {
    // TODO: Implement actual push notification sending using Firebase Admin SDK
    // const message = {
    //   token: deviceToken,
    //   notification: {
    //     title: payload.title,
    //     body: payload.body,
    //   },
    //   data: payload.data,
    //   android: {
    //     notification: {
    //       icon: payload.icon,
    //       sound: payload.sound,
    //       clickAction: payload.clickAction,
    //     },
    //   },
    //   apns: {
    //     payload: {
    //       aps: {
    //         badge: payload.badge,
    //         sound: payload.sound,
    //       },
    //     },
    //   },
    // };
    // 
    // const response = await admin.messaging().send(message);
    // return response;

    // Mock implementation for development
    this.logger.debug(`Mock: Sending push notification to device ${deviceToken.substring(0, 10)}...`);
    
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 100));
    
    // Simulate occasional failures (5% failure rate)
    if (Math.random() < 0.05) {
      throw new Error('Mock push notification failure');
    }
  }

  /**
   * Gets device tokens for a user
   */
  private async getUserDeviceTokens(userId: string): Promise<string[]> {
    // TODO: Implement database query to get user's device tokens
    // This would typically query a user_device_tokens table
    return [];
  }

  /**
   * Stores device token in database
   */
  private async storeDeviceToken(userId: string, deviceToken: string, platform: string): Promise<void> {
    // TODO: Implement database storage
    // This would typically insert/update a user_device_tokens table
  }

  /**
   * Removes device token from database
   */
  private async removeDeviceToken(userId: string, deviceToken: string): Promise<void> {
    // TODO: Implement database removal
    // This would typically delete from user_device_tokens table
  }

  /**
   * Validates device token format
   */
  private isValidDeviceToken(token: string, platform: 'ios' | 'android'): boolean {
    if (!token || token.length < 10) {
      return false;
    }

    // Basic validation based on platform
    switch (platform) {
      case 'ios':
        // iOS tokens are typically 64 characters (hex) or longer for newer formats
        return /^[a-fA-F0-9]{64,}$/.test(token) || token.includes(':');
      
      case 'android':
        // Android FCM tokens are typically longer and contain various characters
        return token.length > 100 && token.includes(':');
      
      default:
        return false;
    }
  }

  /**
   * Cleans up invalid device tokens
   */
  private async cleanupInvalidTokens(
    userId: string,
    deviceTokens: string[],
    results: PromiseSettledResult<void>[]
  ): Promise<void> {
    const invalidTokens: string[] = [];

    results.forEach((result, index) => {
      if (result.status === 'rejected') {
        const error = result.reason;
        
        // Check if error indicates invalid token
        if (this.isInvalidTokenError(error)) {
          invalidTokens.push(deviceTokens[index]);
        }
      }
    });

    if (invalidTokens.length > 0) {
      this.logger.log(`Cleaning up ${invalidTokens.length} invalid tokens for user ${userId}`);
      
      await Promise.all(
        invalidTokens.map(token => this.removeDeviceToken(userId, token))
      );
    }
  }

  /**
   * Determines notification priority from data
   */
  private determinePriority(data?: Record<string, any>): string {
    if (data?.priority) {
      return data.priority;
    }
    
    if (data?.alertLevel === 'CRITICAL' || data?.emergencyLevel) {
      return 'CRITICAL';
    }
    
    if (data?.timeSensitive) {
      return 'HIGH';
    }
    
    return 'MEDIUM';
  }

  /**
   * Sends notification to all devices with retry logic for critical notifications
   */
  private async sendToAllDevices(
    deviceTokens: string[],
    payload: PushNotificationPayload,
    isCritical: boolean = false
  ): Promise<PromiseSettledResult<void>[]> {
    if (isCritical) {
      // For critical notifications, send with retry logic
      const results: PromiseSettledResult<void>[] = [];
      
      for (const token of deviceTokens) {
        let success = false;
        let lastError: any;
        
        // Try up to 2 times for critical notifications
        for (let attempt = 1; attempt <= 2 && !success; attempt++) {
          try {
            await this.sendToDevice(token, payload);
            success = true;
            results.push({ status: 'fulfilled', value: undefined });
          } catch (error) {
            lastError = error;
            if (attempt < 2) {
              // Short delay before retry
              await new Promise(resolve => setTimeout(resolve, 500));
            }
          }
        }
        
        if (!success) {
          results.push({ status: 'rejected', reason: lastError });
        }
      }
      
      return results;
    } else {
      // Regular notifications - single attempt
      return Promise.allSettled(
        deviceTokens.map(token => this.sendToDevice(token, payload))
      );
    }
  }

  /**
   * Checks if error indicates an invalid token
   */
  private isInvalidTokenError(error: any): boolean {
    const errorMessage = error?.message?.toLowerCase() || '';
    
    return (
      errorMessage.includes('invalid token') ||
      errorMessage.includes('not registered') ||
      errorMessage.includes('invalid registration')
    );
  }
}