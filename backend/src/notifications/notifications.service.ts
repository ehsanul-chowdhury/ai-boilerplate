import {
  Injectable,
  Inject,
  Logger,
  Optional,
  NotFoundException,
} from '@nestjs/common';
import { eq, and, isNull, desc } from 'drizzle-orm';
import { DRIZZLE_TOKEN } from '../database/drizzle.provider';
import type { DrizzleDB } from '../database/drizzle.provider';
import {
  notifications,
  notificationPreferences,
  Notification,
  NotificationPreference,
} from '../database/schema';
import {
  NotificationChannel,
  SendNotificationParams,
  SendNotificationResult,
} from './interfaces';

export const NOTIFICATION_CHANNELS = 'NOTIFICATION_CHANNELS';

/**
 * Notification Service
 *
 * Core service for managing notifications across multiple channels.
 * Handles notification creation, delivery, preferences, and tracking.
 *
 * @example
 * ```typescript
 * // Send notification
 * await this.notificationService.send({
 *   userId: user.id,
 *   organizationId: org.id,
 *   type: 'member_added',
 *   title: 'New team member',
 *   message: 'John Doe joined your organization',
 *   channels: ['in-app', 'email'],
 * });
 *
 * // Get unread notifications
 * const unread = await this.notificationService.getUnreadNotifications(userId);
 *
 * // Mark as read
 * await this.notificationService.markAsRead(notificationId, userId);
 * ```
 */
@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);
  private channels: Map<string, NotificationChannel> = new Map();

  constructor(
    @Inject(DRIZZLE_TOKEN) private db: DrizzleDB,
    @Optional()
    @Inject(NOTIFICATION_CHANNELS)
    channels?: NotificationChannel[],
  ) {
    // Register all provided channels
    if (channels) {
      channels.forEach((channel) => {
        this.channels.set(channel.name, channel);
        this.logger.log(`Registered notification channel: ${channel.name}`);
      });
    }
  }

  /**
   * Send a notification through one or more channels
   *
   * Checks user preferences before sending.
   * Always creates an in-app notification.
   *
   * @param params Notification parameters
   * @param channels Channels to send through (default: ['in-app'])
   * @returns Created notification
   */
  async send(
    params: SendNotificationParams & { channels?: string[] },
  ): Promise<Notification> {
    const requestedChannels = params.channels || ['in-app'];

    // Check user preferences for each channel
    const enabledChannels = await this.getEnabledChannels(
      params.userId,
      params.type,
      requestedChannels,
    );

    this.logger.log(
      `Sending notification to user ${params.userId} via channels: ${enabledChannels.join(', ')}`,
    );

    // Send through each enabled channel
    const results = await Promise.allSettled(
      enabledChannels.map((channelName) =>
        this.sendToChannel(channelName, params),
      ),
    );

    // Log any failures
    results.forEach((result, index) => {
      if (result.status === 'rejected') {
        this.logger.error(
          `Failed to send notification via ${enabledChannels[index]}: ${result.reason}`,
        );
      }
    });

    // Always store in-app notification (even if sending fails)
    const [notification] = await this.db
      .insert(notifications)
      .values({
        userId: params.userId,
        organizationId: params.organizationId,
        type: params.type,
        title: params.title,
        message: params.message,
        metadata: params.metadata,
        channel: 'in-app',
      })
      .returning();

    return notification;
  }

  /**
   * Send notification through a specific channel
   */
  private async sendToChannel(
    channelName: string,
    params: SendNotificationParams,
  ): Promise<SendNotificationResult> {
    const channel = this.channels.get(channelName);

    if (!channel) {
      this.logger.warn(`Channel not found: ${channelName}`);
      return { success: false, error: `Channel not found: ${channelName}` };
    }

    try {
      const result = await channel.send(params);
      this.logger.log(
        `Notification sent via ${channelName}: ${result.messageId || 'success'}`,
      );
      return result;
    } catch (error) {
      this.logger.error(
        `Error sending via ${channelName}: ${error.message}`,
        error.stack,
      );
      return { success: false, error: error.message };
    }
  }

  /**
   * Get enabled channels for a user based on their preferences
   */
  private async getEnabledChannels(
    userId: string,
    notificationType: string,
    requestedChannels: string[],
  ): Promise<string[]> {
    // Get user preferences for this notification type
    const preferences = await this.db
      .select()
      .from(notificationPreferences)
      .where(
        and(
          eq(notificationPreferences.userId, userId),
          eq(notificationPreferences.notificationType, notificationType),
        ),
      );

    // If no preferences, allow all requested channels (opt-in by default)
    if (preferences.length === 0) {
      return requestedChannels;
    }

    // Filter requested channels by user preferences
    const preferenceMap = new Map(
      preferences.map((p) => [p.channel, p.enabled]),
    );

    return requestedChannels.filter((channel) => {
      // If preference exists, check if enabled
      if (preferenceMap.has(channel)) {
        return preferenceMap.get(channel);
      }
      // If no preference for this channel, allow by default
      return true;
    });
  }

  /**
   * Get all notifications for a user
   *
   * @param userId User ID
   * @param limit Maximum number of notifications to return
   * @returns List of notifications
   */
  async getNotifications(
    userId: string,
    limit: number = 50,
  ): Promise<Notification[]> {
    return this.db
      .select()
      .from(notifications)
      .where(eq(notifications.userId, userId))
      .orderBy(desc(notifications.createdAt))
      .limit(limit);
  }

  /**
   * Get unread notifications for a user
   */
  async getUnreadNotifications(userId: string): Promise<Notification[]> {
    return this.db
      .select()
      .from(notifications)
      .where(
        and(eq(notifications.userId, userId), isNull(notifications.readAt)),
      )
      .orderBy(desc(notifications.createdAt));
  }

  /**
   * Get unread notification count
   */
  async getUnreadCount(userId: string): Promise<number> {
    const result = await this.db
      .select()
      .from(notifications)
      .where(
        and(eq(notifications.userId, userId), isNull(notifications.readAt)),
      );

    return result.length;
  }

  /**
   * Mark a notification as read
   */
  async markAsRead(
    notificationId: string,
    userId: string,
  ): Promise<Notification> {
    const [notification] = await this.db
      .update(notifications)
      .set({ readAt: new Date() })
      .where(
        and(
          eq(notifications.id, notificationId),
          eq(notifications.userId, userId),
        ),
      )
      .returning();

    if (!notification) {
      throw new NotFoundException('Notification not found');
    }

    return notification;
  }

  /**
   * Mark all notifications as read for a user
   */
  async markAllAsRead(userId: string): Promise<void> {
    await this.db
      .update(notifications)
      .set({ readAt: new Date() })
      .where(
        and(eq(notifications.userId, userId), isNull(notifications.readAt)),
      );
  }

  /**
   * Delete a notification
   */
  async deleteNotification(
    notificationId: string,
    userId: string,
  ): Promise<void> {
    const deleted = await this.db
      .delete(notifications)
      .where(
        and(
          eq(notifications.id, notificationId),
          eq(notifications.userId, userId),
        ),
      )
      .returning({ id: notifications.id });

    if (deleted.length === 0) {
      throw new NotFoundException('Notification not found');
    }
  }

  /**
   * Get user preferences for notifications
   */
  async getPreferences(userId: string): Promise<NotificationPreference[]> {
    return this.db
      .select()
      .from(notificationPreferences)
      .where(eq(notificationPreferences.userId, userId));
  }

  /**
   * Update user notification preference
   */
  async updatePreference(
    userId: string,
    notificationType: string,
    channel: string,
    enabled: boolean,
  ): Promise<NotificationPreference> {
    // Try to update existing preference
    const existing = await this.db
      .select()
      .from(notificationPreferences)
      .where(
        and(
          eq(notificationPreferences.userId, userId),
          eq(notificationPreferences.notificationType, notificationType),
          eq(notificationPreferences.channel, channel),
        ),
      )
      .limit(1);

    if (existing.length > 0) {
      // Update existing
      const [updated] = await this.db
        .update(notificationPreferences)
        .set({ enabled, updatedAt: new Date() })
        .where(eq(notificationPreferences.id, existing[0].id))
        .returning();

      return updated;
    } else {
      // Create new preference
      const [created] = await this.db
        .insert(notificationPreferences)
        .values({
          userId,
          notificationType,
          channel,
          enabled,
        })
        .returning();

      return created;
    }
  }

  /**
   * Register a new notification channel
   *
   * @param channel Channel implementation
   */
  registerChannel(channel: NotificationChannel): void {
    this.channels.set(channel.name, channel);
    this.logger.log(`Registered notification channel: ${channel.name}`);
  }

  /**
   * Get list of registered channels
   */
  getRegisteredChannels(): string[] {
    return Array.from(this.channels.keys());
  }
}
