import { Injectable, Logger } from '@nestjs/common';

export interface SmsMessage {
  to: string;
  message: string;
  priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
}

export interface SmsDeliveryStatus {
  messageId: string;
  status: 'SENT' | 'DELIVERED' | 'FAILED' | 'PENDING';
  deliveredAt?: Date;
  errorMessage?: string;
}

@Injectable()
export class SmsService {
  private readonly logger = new Logger(SmsService.name);
  private readonly maxMessageLength = 160; // Standard SMS length

  constructor() {
    this.initializeSmsService();
  }

  /**
   * Sends SMS to a user with enhanced delivery for critical messages
   * Implements Requirements 8.3, 8.7
   */
  async sendSMS(userId: string, message: string, priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' = 'MEDIUM'): Promise<string> {
    this.logger.log(`Sending SMS to user ${userId} (priority: ${priority})`);

    try {
      // Get user's phone number
      const phoneNumber = await this.getUserPhoneNumber(userId);

      if (!phoneNumber) {
        throw new Error(`No phone number found for user ${userId}`);
      }

      // Validate and format phone number
      const formattedNumber = this.formatPhoneNumber(phoneNumber);
      
      if (!this.isValidPhoneNumber(formattedNumber)) {
        throw new Error(`Invalid phone number for user ${userId}: ${phoneNumber}`);
      }

      // Prepare message with priority indicator for critical messages
      let finalMessage = message;
      if (priority === 'CRITICAL') {
        finalMessage = `[URGENT] ${message}`;
      }

      // Truncate message if too long
      const truncatedMessage = this.truncateMessage(finalMessage);

      // Send SMS with retry logic for critical messages
      const messageId = await this.sendSmsWithRetry({
        to: formattedNumber,
        message: truncatedMessage,
        priority,
      }, priority === 'CRITICAL' ? 3 : 1);

      this.logger.log(`SMS sent successfully to user ${userId}, message ID: ${messageId}`);
      return messageId;
    } catch (error) {
      this.logger.error(`Failed to send SMS to user ${userId}:`, error);
      throw error;
    }
  }

  /**
   * Sends critical SMS with guaranteed delivery attempts
   * Implements Requirements 8.7
   */
  async sendCriticalSMS(
    userId: string,
    message: string,
    maxRetries: number = 3
  ): Promise<{ messageId: string; deliveryAttempts: number; delivered: boolean }> {
    this.logger.log(`Sending critical SMS to user ${userId} with ${maxRetries} max retries`);

    let deliveryAttempts = 0;
    let lastError: any;
    
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      deliveryAttempts = attempt;
      
      try {
        const messageId = await this.sendSMS(userId, message, 'CRITICAL');
        
        // Verify delivery for critical messages
        const delivered = await this.verifySMSDelivery(messageId);
        
        return {
          messageId,
          deliveryAttempts,
          delivered,
        };
      } catch (error) {
        lastError = error;
        this.logger.warn(`Critical SMS attempt ${attempt} failed for user ${userId}:`, error);
        
        if (attempt < maxRetries) {
          // Exponential backoff
          const delay = Math.pow(2, attempt - 1) * 2000;
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }
    }

    throw new Error(`Critical SMS failed after ${maxRetries} attempts: ${lastError?.message}`);
  }

  /**
   * Sends SMS to multiple users
   */
  async sendBulkSMS(
    userIds: string[],
    message: string,
    priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' = 'MEDIUM'
  ): Promise<{ successful: string[]; failed: string[] }> {
    this.logger.log(`Sending bulk SMS to ${userIds.length} users`);

    const successful: string[] = [];
    const failed: string[] = [];

    // Process in batches to avoid overwhelming the SMS service
    const batchSize = 10;
    for (let i = 0; i < userIds.length; i += batchSize) {
      const batch = userIds.slice(i, i + batchSize);
      
      const results = await Promise.allSettled(
        batch.map(userId => this.sendSMS(userId, message, priority))
      );

      results.forEach((result, index) => {
        const userId = batch[index];
        if (result.status === 'fulfilled') {
          successful.push(userId);
        } else {
          failed.push(userId);
          this.logger.error(`Failed to send SMS to user ${userId}:`, result.reason);
        }
      });

      // Add delay between batches to respect rate limits
      if (i + batchSize < userIds.length) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }

    this.logger.log(`Bulk SMS completed: ${successful.length} successful, ${failed.length} failed`);
    return { successful, failed };
  }

  /**
   * Gets SMS delivery status
   */
  async getDeliveryStatus(messageId: string): Promise<SmsDeliveryStatus> {
    this.logger.debug(`Getting delivery status for message ${messageId}`);

    try {
      // TODO: Implement actual SMS service API call to get delivery status
      // This would typically call the SMS provider's API (Twilio, AWS SNS, etc.)
      
      // Mock implementation
      return {
        messageId,
        status: 'DELIVERED',
        deliveredAt: new Date(),
      };
    } catch (error) {
      this.logger.error(`Failed to get delivery status for message ${messageId}:`, error);
      throw error;
    }
  }

  /**
   * Gets SMS delivery statistics
   */
  async getDeliveryStats(userId?: string): Promise<{
    sent: number;
    delivered: number;
    failed: number;
    pending: number;
  }> {
    // TODO: Implement statistics collection
    return {
      sent: 0,
      delivered: 0,
      failed: 0,
      pending: 0,
    };
  }

  /**
   * Validates phone number for SMS delivery
   */
  async validatePhoneNumber(phoneNumber: string): Promise<boolean> {
    const formatted = this.formatPhoneNumber(phoneNumber);
    return this.isValidPhoneNumber(formatted);
  }

  /**
   * Initializes SMS service
   */
  private initializeSmsService(): void {
    // TODO: Initialize SMS service (Twilio, AWS SNS, etc.)
    // const twilio = require('twilio');
    // this.smsClient = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);

    this.logger.log('SMS service initialized');
  }

  /**
   * Sends SMS message through provider with retry logic
   */
  private async sendSmsWithRetry(smsMessage: SmsMessage, maxRetries: number = 1): Promise<string> {
    let lastError: any;
    
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        return await this.sendSmsMessage(smsMessage);
      } catch (error) {
        lastError = error;
        this.logger.warn(`SMS send attempt ${attempt} failed:`, error);
        
        if (attempt < maxRetries) {
          // Wait before retry
          const delay = attempt * 1000;
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }
    }
    
    throw lastError;
  }

  /**
   * Verifies SMS delivery status
   */
  private async verifySMSDelivery(messageId: string): Promise<boolean> {
    try {
      // Wait a bit for delivery status to be available
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      const status = await this.getDeliveryStatus(messageId);
      return status.status === 'DELIVERED';
    } catch (error) {
      this.logger.warn(`Failed to verify SMS delivery for message ${messageId}:`, error);
      return false;
    }
  }
  private async sendSmsMessage(smsMessage: SmsMessage): Promise<string> {
    // TODO: Implement actual SMS sending using provider API
    // Example with Twilio:
    // const message = await this.smsClient.messages.create({
    //   body: smsMessage.message,
    //   from: process.env.TWILIO_PHONE_NUMBER,
    //   to: smsMessage.to,
    // });
    // return message.sid;

    // Mock implementation for development
    const messageId = `sms_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    this.logger.debug(`Mock: Sending SMS to ${smsMessage.to}: ${smsMessage.message}`);
    
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 200));
    
    // Simulate occasional failures (2% failure rate)
    if (Math.random() < 0.02) {
      throw new Error('Mock SMS delivery failure');
    }

    return messageId;
  }

  /**
   * Gets user's phone number from database
   */
  private async getUserPhoneNumber(userId: string): Promise<string | null> {
    // TODO: Implement database query to get user's phone number
    // This would typically query the users table
    return null;
  }

  /**
   * Formats phone number to international format
   */
  private formatPhoneNumber(phoneNumber: string): string {
    // Remove all non-digit characters
    const digits = phoneNumber.replace(/\D/g, '');

    // Add country code if missing (assuming India +91)
    if (digits.length === 10) {
      return `+91${digits}`;
    }

    // If already has country code
    if (digits.length === 12 && digits.startsWith('91')) {
      return `+${digits}`;
    }

    // If has + prefix
    if (phoneNumber.startsWith('+')) {
      return phoneNumber;
    }

    return `+${digits}`;
  }

  /**
   * Validates phone number format
   */
  private isValidPhoneNumber(phoneNumber: string): boolean {
    // Basic validation for Indian phone numbers
    const indianPhoneRegex = /^\+91[6-9]\d{9}$/;
    
    // Also accept international format
    const internationalPhoneRegex = /^\+\d{10,15}$/;
    
    return indianPhoneRegex.test(phoneNumber) || internationalPhoneRegex.test(phoneNumber);
  }

  /**
   * Truncates message to fit SMS length limits
   */
  private truncateMessage(message: string): string {
    if (message.length <= this.maxMessageLength) {
      return message;
    }

    // Truncate and add ellipsis
    const truncated = message.substring(0, this.maxMessageLength - 3) + '...';
    
    this.logger.warn(`Message truncated from ${message.length} to ${truncated.length} characters`);
    
    return truncated;
  }
}