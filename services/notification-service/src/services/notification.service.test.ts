import { Test, TestingModule } from '@nestjs/testing';
import { NotificationService } from './notification.service';
import { WebSocketService } from './websocket.service';
import { PushNotificationService } from './push-notification.service';
import { SmsService } from './sms.service';
import { EmailService } from './email.service';

describe('NotificationService', () => {
  let service: NotificationService;
  let webSocketService: jest.Mocked<WebSocketService>;
  let pushNotificationService: jest.Mocked<PushNotificationService>;
  let smsService: jest.Mocked<SmsService>;
  let emailService: jest.Mocked<EmailService>;

  beforeEach(async () => {
    const mockWebSocketService = {
      sendToUser: jest.fn(),
      broadcast: jest.fn(),
    };

    const mockPushNotificationService = {
      sendPushNotification: jest.fn(),
    };

    const mockSmsService = {
      sendSMS: jest.fn(),
    };

    const mockEmailService = {
      sendEmail: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NotificationService,
        {
          provide: WebSocketService,
          useValue: mockWebSocketService,
        },
        {
          provide: PushNotificationService,
          useValue: mockPushNotificationService,
        },
        {
          provide: SmsService,
          useValue: mockSmsService,
        },
        {
          provide: EmailService,
          useValue: mockEmailService,
        },
      ],
    }).compile();

    service = module.get<NotificationService>(NotificationService);
    webSocketService = module.get(WebSocketService);
    pushNotificationService = module.get(PushNotificationService);
    smsService = module.get(SmsService);
    emailService = module.get(EmailService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('sendNotification', () => {
    it('should send notification through WebSocket channel', async () => {
      const notification = {
        recipientId: 'user123',
        type: 'CONSOLIDATION_REQUEST' as const,
        channel: ['WEBSOCKET' as const],
        title: 'Test Notification',
        message: 'This is a test notification',
        priority: 'MEDIUM' as const,
      };

      webSocketService.sendToUser.mockResolvedValue(true);

      const result = await service.sendNotification(notification);

      expect(result).toBeDefined();
      expect(result.recipientId).toBe('user123');
      expect(result.status).toBe('SENT');
      expect(webSocketService.sendToUser).toHaveBeenCalledWith(
        'user123',
        expect.objectContaining({
          type: 'notification',
          notification: expect.objectContaining({
            title: 'Test Notification',
            message: 'This is a test notification',
          }),
        })
      );
    });

    it('should send notification through multiple channels for critical priority', async () => {
      const notification = {
        recipientId: 'user123',
        type: 'SYSTEM_ALERT' as const,
        channel: ['WEBSOCKET' as const, 'PUSH' as const, 'SMS' as const],
        title: 'Critical Alert',
        message: 'This is a critical alert',
        priority: 'CRITICAL' as const,
      };

      webSocketService.sendToUser.mockResolvedValue(true);
      pushNotificationService.sendPushNotification.mockResolvedValue();
      smsService.sendSMS.mockResolvedValue('sms123');

      const result = await service.sendNotification(notification);

      expect(result).toBeDefined();
      expect(result.status).toBe('SENT');
      expect(webSocketService.sendToUser).toHaveBeenCalled();
      expect(pushNotificationService.sendPushNotification).toHaveBeenCalled();
      expect(smsService.sendSMS).toHaveBeenCalled();
    });
  });

  describe('sendCriticalAlert', () => {
    it('should send critical alert to multiple recipients', async () => {
      const recipientIds = ['user1', 'user2', 'user3'];
      const title = 'System Emergency';
      const message = 'Critical system failure detected';

      webSocketService.sendToUser.mockResolvedValue(true);
      pushNotificationService.sendPushNotification.mockResolvedValue();
      smsService.sendSMS.mockResolvedValue('sms123');

      const results = await service.sendCriticalAlert(recipientIds, title, message);

      expect(results).toHaveLength(3);
      expect(results[0].priority).toBe('CRITICAL');
      expect(results[0].channel).toEqual(['PUSH', 'SMS', 'WEBSOCKET', 'IN_APP']);
    });
  });

  describe('broadcastSystemUpdate', () => {
    it('should broadcast system update to all connected users', async () => {
      const updateType = 'VEHICLE_LOCATION_UPDATE';
      const data = { vehicleId: 'vehicle123', location: { lat: 12.9716, lng: 77.5946 } };

      webSocketService.broadcast.mockResolvedValue();

      await service.broadcastSystemUpdate(updateType, data);

      expect(webSocketService.broadcast).toHaveBeenCalledWith({
        type: updateType,
        data,
        timestamp: expect.any(Date),
      });
    });

    it('should broadcast system update to specific users', async () => {
      const updateType = 'ROUTE_OPTIMIZATION';
      const data = { routeId: 'route123' };
      const targetUsers = ['dispatcher1', 'dispatcher2'];

      webSocketService.sendToUser.mockResolvedValue(true);

      await service.broadcastSystemUpdate(updateType, data, targetUsers);

      expect(webSocketService.sendToUser).toHaveBeenCalledTimes(2);
      expect(webSocketService.sendToUser).toHaveBeenCalledWith('dispatcher1', {
        type: updateType,
        data,
        timestamp: expect.any(Date),
      });
      expect(webSocketService.sendToUser).toHaveBeenCalledWith('dispatcher2', {
        type: updateType,
        data,
        timestamp: expect.any(Date),
      });
    });
  });
});