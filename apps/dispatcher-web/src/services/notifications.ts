import { api } from './api';

export interface DriverNotification {
  driverId: string;
  type: 'consolidation_approved' | 'consolidation_rejected' | 'route_update' | 'system_alert';
  title: string;
  message: string;
  data?: any;
  priority: 'low' | 'medium' | 'high' | 'urgent';
}

export interface NotificationResult {
  success: boolean;
  notificationId?: string;
  error?: string;
}

class NotificationService {
  async notifyDriver(notification: DriverNotification): Promise<NotificationResult> {
    try {
      const response = await api.sendDriverNotification(notification);
      return {
        success: true,
        notificationId: response.id,
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message || 'Failed to send notification',
      };
    }
  }

  async notifyConsolidationApproved(
    driverId: string,
    parcelId: string,
    vehicleId: string,
    estimatedImpact: { minutes: number; kilometers: number }
  ): Promise<NotificationResult> {
    return this.notifyDriver({
      driverId,
      type: 'consolidation_approved',
      title: 'New Consolidation Assignment',
      message: `You have been assigned parcel ${parcelId}. Estimated impact: +${estimatedImpact.minutes} minutes, +${estimatedImpact.kilometers} km.`,
      data: {
        parcelId,
        vehicleId,
        estimatedImpact,
        actionRequired: true,
      },
      priority: 'high',
    });
  }

  async notifyConsolidationRejected(
    driverId: string,
    parcelId: string,
    reason: string
  ): Promise<NotificationResult> {
    return this.notifyDriver({
      driverId,
      type: 'consolidation_rejected',
      title: 'Consolidation Request Cancelled',
      message: `The consolidation request for parcel ${parcelId} has been cancelled. Reason: ${reason}`,
      data: {
        parcelId,
        reason,
      },
      priority: 'medium',
    });
  }

  async notifyRouteUpdate(
    driverId: string,
    message: string,
    routeData: any
  ): Promise<NotificationResult> {
    return this.notifyDriver({
      driverId,
      type: 'route_update',
      title: 'Route Update',
      message,
      data: routeData,
      priority: 'medium',
    });
  }

  async notifySystemAlert(
    driverId: string,
    alertType: string,
    message: string
  ): Promise<NotificationResult> {
    return this.notifyDriver({
      driverId,
      type: 'system_alert',
      title: `System Alert: ${alertType}`,
      message,
      priority: 'urgent',
    });
  }

  // Batch notifications for multiple drivers
  async notifyMultipleDrivers(notifications: DriverNotification[]): Promise<NotificationResult[]> {
    const results = await Promise.allSettled(
      notifications.map(notification => this.notifyDriver(notification))
    );

    return results.map(result => 
      result.status === 'fulfilled' 
        ? result.value 
        : { success: false, error: 'Failed to send notification' }
    );
  }
}

export const notificationService = new NotificationService();