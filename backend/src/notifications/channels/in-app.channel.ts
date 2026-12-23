import { Injectable, Logger } from '@nestjs/common';
import {
  NotificationChannel,
  SendNotificationParams,
  SendNotificationResult,
} from '../interfaces';

/**
 * In-App Notification Channel
 *
 * Stores notifications in the database for display in the app UI.
 * This channel is always included and enabled by default.
 *
 * The actual storage is handled by NotificationsService.
 * This channel just returns success immediately.
 */
@Injectable()
export class InAppChannel implements NotificationChannel {
  readonly name = 'in-app';
  private readonly logger = new Logger(InAppChannel.name);

  async send(params: SendNotificationParams): Promise<SendNotificationResult> {
    this.logger.log(
      `In-app notification created for user ${params.userId}: ${params.title}`,
    );

    // NotificationsService already stores the notification in the database
    // This channel just needs to return success
    return {
      success: true,
      messageId: `in-app-${Date.now()}`,
    };
  }

  async isAvailable(): Promise<boolean> {
    // In-app channel is always available
    return true;
  }
}
