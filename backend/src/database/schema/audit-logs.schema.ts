import {
  pgTable,
  uuid,
  text,
  timestamp,
  jsonb,
  inet,
} from 'drizzle-orm/pg-core';
import { organizations } from './organizations.schema';
import { profiles } from './profiles.schema';

/**
 * Audit Logs Table
 *
 * Tracks user actions for compliance, debugging, and security.
 * Organization-scoped with full context capture.
 */
export const auditLogs = pgTable('audit_logs', {
  id: uuid('id').primaryKey().defaultRandom(),

  // Who & Where
  userId: uuid('user_id').references(() => profiles.id, {
    onDelete: 'set null',
  }), // NULL if user deleted
  organizationId: uuid('organization_id').references(() => organizations.id, {
    onDelete: 'cascade',
  }), // NULL for global actions

  // What
  action: text('action').notNull(), // 'member.added', 'organization.updated', 'subscription.canceled'
  resourceType: text('resource_type').notNull(), // 'member', 'organization', 'subscription'
  resourceId: text('resource_id'), // ID of the affected resource

  // Context
  changes: jsonb('changes'), // Before/after values: { field: { before, after } }
  metadata: jsonb('metadata'), // Additional context (request params, etc)

  // Request Info
  ipAddress: inet('ip_address'), // User's IP address
  userAgent: text('user_agent'), // User's browser/client

  // When
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Types
export type AuditLog = typeof auditLogs.$inferSelect;
export type NewAuditLog = typeof auditLogs.$inferInsert;
