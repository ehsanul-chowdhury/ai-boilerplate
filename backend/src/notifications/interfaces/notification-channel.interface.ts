/**
 * Notification Channel Interface
 *
 * Abstract interface for notification delivery channels.
 * Projects can implement custom channels (SMS, Push, Slack, etc).
 */

export interface SendNotificationParams {
  userId: string;
  organizationId?: string;
  type: string;
  title: string;
  message: string;
  metadata?: Record<string, any>;
}

export interface SendNotificationResult {
  success: boolean;
  messageId?: string;
  error?: string;
}

/**
 * Notification Channel Interface
 *
 * Implement this interface for each notification delivery channel.
 *
 * Built-in channels:
 * - InAppChannel (always included, stores in database)
 * - EmailChannel (delegates to EmailService)
 *
 * Custom channels you can implement:
 * - SmsChannel (Twilio, etc)
 * - PushChannel (Firebase Cloud Messaging, etc)
 * - SlackChannel (for team notifications)
 * - WebhookChannel (for integrations)
 *
 * @example
 * ```typescript
 * @Injectable()
 * export class SmsChannel implements NotificationChannel {
 *   readonly name = 'sms';
 *
 *   async send(params: SendNotificationParams): Promise<SendNotificationResult> {
 *     // Send SMS via Twilio
 *   }
 * }
 * ```
 */
export abstract class NotificationChannel {
  /**
   * Channel name (e.g., 'email', 'sms', 'push', 'in-app')
   */
  abstract readonly name: string;

  /**
   * Send a notification via this channel
   *
   * @param params Notification parameters
   * @returns Send result with success status
   */
  abstract send(
    params: SendNotificationParams,
  ): Promise<SendNotificationResult>;

  /**
   * Check if this channel is available/configured
   *
   * @returns true if channel is ready to send notifications
   */
  abstract isAvailable?(): Promise<boolean>;
}
