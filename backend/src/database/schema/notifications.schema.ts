import {
  pgTable,
  uuid,
  text,
  timestamp,
  boolean,
  jsonb,
} from 'drizzle-orm/pg-core';
import { organizations } from './organizations.schema';
import { profiles } from './profiles.schema';

/**
 * Notifications Table
 *
 * Stores all notifications for users. Supports multiple channels
 * (in-app, email, SMS, push) and organization-scoped notifications.
 */
export const notifications = pgTable('notifications', {
  id: uuid('id').primaryKey().defaultRandom(),

  // User & Organization
  userId: uuid('user_id')
    .notNull()
    .references(() => profiles.id, { onDelete: 'cascade' }),

  organizationId: uuid('organization_id').references(() => organizations.id, {
    onDelete: 'cascade',
  }), // NULL for global notifications

  // Notification Content
  type: text('type').notNull(), // 'invitation', 'member_added', 'subscription_expiring', etc
  title: text('title').notNull(),
  message: text('message').notNull(),

  // Metadata
  metadata: jsonb('metadata'), // Additional context (links, IDs, etc)

  // Channel & Status
  channel: text('channel').notNull().default('in-app'), // 'in-app', 'email', 'sms', 'push'
  readAt: timestamp('read_at'), // NULL = unread

  // Timestamps
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

/**
 * Notification Preferences Table
 *
 * User preferences for each notification type and channel.
 * Allows users to opt-in/opt-out of specific notification types.
 */
export const notificationPreferences = pgTable('notification_preferences', {
  id: uuid('id').primaryKey().defaultRandom(),

  userId: uuid('user_id')
    .notNull()
    .references(() => profiles.id, { onDelete: 'cascade' }),

  // Notification type (e.g., 'invitation', 'member_added')
  notificationType: text('notification_type').notNull(),

  // Channel (e.g., 'email', 'sms', 'push', 'in-app')
  channel: text('channel').notNull(),

  // Whether this notification type is enabled for this channel
  enabled: boolean('enabled').notNull().default(true),

  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Indexes for performance
export type Notification = typeof notifications.$inferSelect;
export type NewNotification = typeof notifications.$inferInsert;

export type NotificationPreference =
  typeof notificationPreferences.$inferSelect;
export type NewNotificationPreference =
  typeof notificationPreferences.$inferInsert;
