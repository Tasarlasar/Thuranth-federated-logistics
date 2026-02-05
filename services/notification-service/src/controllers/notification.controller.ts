import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  HttpStatus,
  HttpException,
} from '@nestjs/common';
import {
  Notification,
  NotificationPreferences,
  ApiResponse,
} from '@thuranth/shared-types';
import { NotificationService } from '../services/notification.service';
import { WebSocketService } from '../services/websocket.service';

@Controller('notifications')
export class NotificationController {
  constructor(
    private notificationService: NotificationService,
    private webSocketService: WebSocketService,
  ) {}

  /**
   * Sends a notification
   * POST /notifications/send
   */
  @Post('send')
  async sendNotification(
    @Body() notification: Omit<Notification, 'id' | 'status' | 'createdAt'>
  ): Promise<ApiResponse<Notification>> {
    try {
      const result = await this.notificationService.sendNotification(notification);
      
      return {
        success: true,
        data: result,
        timestamp: new Date(),
      };
    } catch (error) {
      throw new HttpException(
        {
          success: false,
          error: error.message,
          timestamp: new Date(),
        },
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * Sends critical alert to multiple recipients
   * POST /notifications/critical-alert
   */
  @Post('critical-alert')
  async sendCriticalAlert(
    @Body() alert: {
      recipientIds: string[];
      title: string;
      message: string;
      data?: Record<string, any>;
    }
  ): Promise<ApiResponse<Notification[]>> {
    try {
      const result = await this.notificationService.sendCriticalAlert(
        alert.recipientIds,
        alert.title,
        alert.message,
        alert.data
      );
      
      return {
        success: true,
        data: result,
        timestamp: new Date(),
      };
    } catch (error) {
      throw new HttpException(
        {
          success: false,
          error: error.message,
          timestamp: new Date(),
        },
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * Sends emergency notification with escalation
   * POST /notifications/emergency
   */
  @Post('emergency')
  async sendEmergencyNotification(
    @Body() emergency: {
      primaryRecipients: string[];
      escalationRecipients: string[];
      title: string;
      message: string;
      data?: Record<string, any>;
      escalationDelayMs?: number;
    }
  ): Promise<ApiResponse<{
    primaryNotifications: Notification[];
    escalationScheduled: boolean;
  }>> {
    try {
      const result = await this.notificationService.sendEmergencyNotification(
        emergency.primaryRecipients,
        emergency.escalationRecipients,
        emergency.title,
        emergency.message,
        emergency.data,
        emergency.escalationDelayMs
      );
      
      return {
        success: true,
        data: result,
        timestamp: new Date(),
      };
    } catch (error) {
      throw new HttpException(
        {
          success: false,
          error: error.message,
          timestamp: new Date(),
        },
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * Sends consolidation request to driver
   * POST /notifications/consolidation-request
   */
  @Post('consolidation-request')
  async sendConsolidationRequest(
    @Body() request: {
      driverId: string;
      parcelId: string;
      vehicleId: string;
      consolidationDetails: any;
    }
  ): Promise<ApiResponse<Notification>> {
    try {
      const result = await this.notificationService.sendConsolidationRequest(
        request.driverId,
        request.parcelId,
        request.vehicleId,
        request.consolidationDetails
      );
      
      return {
        success: true,
        data: result,
        timestamp: new Date(),
      };
    } catch (error) {
      throw new HttpException(
        {
          success: false,
          error: error.message,
          timestamp: new Date(),
        },
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * Sends SLA risk alert
   * POST /notifications/sla-risk-alert
   */
  @Post('sla-risk-alert')
  async sendSLARiskAlert(
    @Body() alert: {
      dispatcherId: string;
      parcelId: string;
      vehicleId: string;
      riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
      estimatedDelay: number;
    }
  ): Promise<ApiResponse<Notification>> {
    try {
      const result = await this.notificationService.sendSLARiskAlert(
        alert.dispatcherId,
        alert.parcelId,
        alert.vehicleId,
        alert.riskLevel,
        alert.estimatedDelay
      );
      
      return {
        success: true,
        data: result,
        timestamp: new Date(),
      };
    } catch (error) {
      throw new HttpException(
        {
          success: false,
          error: error.message,
          timestamp: new Date(),
        },
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * Broadcasts system update
   * POST /notifications/broadcast
   */
  @Post('broadcast')
  async broadcastSystemUpdate(
    @Body() broadcast: {
      updateType: string;
      data: any;
      targetUsers?: string[];
    }
  ): Promise<ApiResponse<{ broadcasted: boolean }>> {
    try {
      await this.notificationService.broadcastSystemUpdate(
        broadcast.updateType,
        broadcast.data,
        broadcast.targetUsers
      );
      
      return {
        success: true,
        data: { broadcasted: true },
        timestamp: new Date(),
      };
    } catch (error) {
      throw new HttpException(
        {
          success: false,
          error: error.message,
          timestamp: new Date(),
        },
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * Accepts/responds to a notification
   * POST /notifications/:id/accept
   */
  @Post(':id/accept')
  async acceptNotification(
    @Param('id') notificationId: string,
    @Body() body: { response: 'ACCEPT' | 'ESCALATE'; driverId: string }
  ): Promise<ApiResponse<{ 
    success: boolean; 
    message: string; 
    notification?: any;
    blockchain?: any;
  }>> {
    try {
      const result = await this.notificationService.acceptNotification(
        notificationId, 
        body.response, 
        body.driverId
      );
      
      return {
        success: true,
        data: result,
        timestamp: new Date(),
      };
    } catch (error) {
      throw new HttpException(
        {
          success: false,
          error: error.message,
          timestamp: new Date(),
        },
        HttpStatus.BAD_REQUEST
      );
    }
  }

  /**
   * Marks notification as read
   * POST /notifications/:id/read
   */
  @Post(':id/read')
  async markAsRead(
    @Param('id') notificationId: string,
    @Body() body: { userId: string }
  ): Promise<ApiResponse<{ marked: boolean }>> {
    try {
      await this.notificationService.markAsRead(notificationId, body.userId);
      
      return {
        success: true,
        data: { marked: true },
        timestamp: new Date(),
      };
    } catch (error) {
      throw new HttpException(
        {
          success: false,
          error: error.message,
          timestamp: new Date(),
        },
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * Gets notification history for a user
   * GET /notifications/history/:userId
   */
  @Get('history/:userId')
  async getNotificationHistory(
    @Param('userId') userId: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string
  ): Promise<ApiResponse<Notification[]>> {
    try {
      const limitNum = limit ? parseInt(limit, 10) : 50;
      const offsetNum = offset ? parseInt(offset, 10) : 0;
      
      const notifications = await this.notificationService.getNotificationHistory(
        userId,
        limitNum,
        offsetNum
      );
      
      return {
        success: true,
        data: notifications,
        timestamp: new Date(),
      };
    } catch (error) {
      throw new HttpException(
        {
          success: false,
          error: error.message,
          timestamp: new Date(),
        },
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * Gets WebSocket connection status
   * GET /notifications/websocket/status
   */
  @Get('websocket/status')
  async getWebSocketStatus(): Promise<ApiResponse<{
    connectedUsers: number;
    totalConnections: number;
    connectedUserIds: string[];
    healthStatus: any[];
  }>> {
    try {
      const connectedUserIds = this.webSocketService.getConnectedUsers();
      const totalConnections = this.webSocketService.getTotalConnections();
      const healthStatus = this.webSocketService.getConnectionHealthStatus();
      
      return {
        success: true,
        data: {
          connectedUsers: connectedUserIds.length,
          totalConnections,
          connectedUserIds,
          healthStatus,
        },
        timestamp: new Date(),
      };
    } catch (error) {
      throw new HttpException(
        {
          success: false,
          error: error.message,
          timestamp: new Date(),
        },
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * Sends heartbeat to all connected clients
   * POST /notifications/websocket/heartbeat
   */
  @Post('websocket/heartbeat')
  async sendHeartbeat(): Promise<ApiResponse<{ sent: boolean }>> {
    try {
      this.webSocketService.sendHeartbeat();
      
      return {
        success: true,
        data: { sent: true },
        timestamp: new Date(),
      };
    } catch (error) {
      throw new HttpException(
        {
          success: false,
          error: error.message,
          timestamp: new Date(),
        },
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * Health check endpoint
   * GET /notifications/health
   */
  @Get('health')
  async healthCheck(): Promise<ApiResponse<{ status: string; timestamp: string }>> {
    return {
      success: true,
      data: {
        status: 'healthy',
        timestamp: new Date().toISOString(),
      },
      timestamp: new Date(),
    };
  }
}