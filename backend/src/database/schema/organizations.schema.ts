import { jsonb, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { profiles } from './profiles.schema';

/**
 * Organizations table - core of multi-tenancy
 * Each user can belong to multiple organizations
 */
export const organizations = pgTable('organizations', {
  id: uuid('id').primaryKey().defaultRandom().notNull(),

  // URL-friendly identifier
  slug: text('slug').unique().notNull(),

  name: text('name').notNull(),

  logoUrl: text('logo_url'),

  // Flexible JSON storage for custom fields
  metadata: jsonb('metadata').default({}).notNull(),

  createdAt: timestamp('created_at', { withTimezone: true })
    .defaultNow()
    .notNull(),

  updatedAt: timestamp('updated_at', { withTimezone: true })
    .defaultNow()
    .notNull(),

  // Soft delete
  deletedAt: timestamp('deleted_at', { withTimezone: true }),
  deletedBy: uuid('deleted_by').references(() => profiles.id),
});

export type Organization = typeof organizations.$inferSelect;
export type NewOrganization = typeof organizations.$inferInsert;
