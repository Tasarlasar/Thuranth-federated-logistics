import { Module } from '@nestjs/common';
import { NotificationService } from './services/notification.service';
import { WebSocketService } from './services/websocket.service';
import { PushNotificationService } from './services/push-notification.service';
import { SmsService } from './services/sms.service';
import { EmailService } from './services/email.service';
import { NotificationController } from './controllers/notification.controller';
import { HealthController } from './controllers/health.controller';

@Module({
  controllers: [NotificationController, HealthController],
  providers: [
    NotificationService,
    WebSocketService,
    PushNotificationService,
    SmsService,
    EmailService,
  ],
  exports: [
    NotificationService,
    WebSocketService,
  ],
})
export class NotificationServiceModule {}