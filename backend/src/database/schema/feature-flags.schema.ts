import {
  pgTable,
  uuid,
  text,
  boolean,
  integer,
  timestamp,
} from 'drizzle-orm/pg-core';

export const featureFlags = pgTable('feature_flags', {
  id: uuid('id').primaryKey().defaultRandom(),
  slug: text('slug').unique().notNull(),
  name: text('name').notNull(),
  description: text('description'),
  enabled: boolean('enabled').default(false),
  rolloutPercentage: integer('rollout_percentage').default(0),
  createdAt: timestamp('created_at').defaultNow(),
});

export const planFeatures = pgTable('plan_features', {
  id: uuid('id').primaryKey().defaultRandom(),
  planSlug: text('plan_slug').notNull(),
  featureSlug: text('feature_slug').notNull(),
  limitValue: integer('limit_value'), // NULL = unlimited
  createdAt: timestamp('created_at').defaultNow(),
});
