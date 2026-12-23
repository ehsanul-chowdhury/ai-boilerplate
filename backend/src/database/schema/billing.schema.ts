import {
  pgTable,
  uuid,
  text,
  integer,
  timestamp,
  boolean,
  jsonb,
} from 'drizzle-orm/pg-core';
import { organizations } from './organizations.schema';

/**
 * Subscription Plans
 * Defines available pricing tiers and their features
 */
export const subscriptionPlans = pgTable('subscription_plans', {
  id: uuid('id').primaryKey().defaultRandom(),
  slug: text('slug').unique().notNull(), // 'trial', 'starter', 'pro', 'enterprise'
  name: text('name').notNull(),
  description: text('description'),
  priceCents: integer('price_cents').notNull(), // Price in cents (e.g., 1999 = $19.99)
  interval: text('interval').notNull(), // 'month', 'year'
  trialDays: integer('trial_days').default(0),
  features: jsonb('features'), // JSON array of feature slugs
  metadata: jsonb('metadata'), // Additional plan metadata
  isActive: boolean('is_active').default(true),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

/**
 * Subscriptions
 * Tracks organization's current subscription
 */
export const subscriptions = pgTable('subscriptions', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizationId: uuid('organization_id')
    .notNull()
    .references(() => organizations.id, { onDelete: 'cascade' }),
  planId: uuid('plan_id')
    .notNull()
    .references(() => subscriptionPlans.id),
  status: text('status').notNull(), // 'active', 'trialing', 'past_due', 'canceled', 'expired'

  // Billing provider data (Stripe, Paddle, etc)
  providerName: text('provider_name'), // 'stripe', 'paddle', null for manual
  providerSubscriptionId: text('provider_subscription_id'), // External subscription ID
  providerCustomerId: text('provider_customer_id'), // External customer ID

  // Subscription dates
  currentPeriodStart: timestamp('current_period_start').notNull(),
  currentPeriodEnd: timestamp('current_period_end').notNull(),
  trialStart: timestamp('trial_start'),
  trialEnd: timestamp('trial_end'),
  canceledAt: timestamp('canceled_at'),
  cancelAtPeriodEnd: boolean('cancel_at_period_end').default(false),

  // Metadata
  metadata: jsonb('metadata'), // Additional subscription data
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

/**
 * Invoices
 * Billing history and payment records
 */
export const invoices = pgTable('invoices', {
  id: uuid('id').primaryKey().defaultRandom(),
  subscriptionId: uuid('subscription_id')
    .notNull()
    .references(() => subscriptions.id, { onDelete: 'cascade' }),
  organizationId: uuid('organization_id')
    .notNull()
    .references(() => organizations.id, { onDelete: 'cascade' }),

  // Invoice details
  invoiceNumber: text('invoice_number').unique(),
  amountCents: integer('amount_cents').notNull(),
  taxCents: integer('tax_cents').default(0),
  totalCents: integer('total_cents').notNull(),
  currency: text('currency').default('usd'),

  // Payment status
  status: text('status').notNull(), // 'draft', 'open', 'paid', 'void', 'uncollectible'
  paidAt: timestamp('paid_at'),
  dueDate: timestamp('due_date'),

  // Provider data
  providerName: text('provider_name'),
  providerInvoiceId: text('provider_invoice_id'),
  providerInvoiceUrl: text('provider_invoice_url'),

  // Metadata
  description: text('description'),
  metadata: jsonb('metadata'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

/**
 * Usage Records
 * Track metered usage for billing (e.g., API calls, members, events)
 */
export const usageRecords = pgTable('usage_records', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizationId: uuid('organization_id')
    .notNull()
    .references(() => organizations.id, { onDelete: 'cascade' }),
  subscriptionId: uuid('subscription_id').references(() => subscriptions.id, {
    onDelete: 'set null',
  }),

  // Usage details
  metric: text('metric').notNull(), // 'members', 'api_calls', 'events', etc
  quantity: integer('quantity').notNull(),
  unit: text('unit'), // 'count', 'hours', 'gb', etc

  // Period
  periodStart: timestamp('period_start').notNull(),
  periodEnd: timestamp('period_end').notNull(),

  // Metadata
  metadata: jsonb('metadata'),
  createdAt: timestamp('created_at').defaultNow(),
});

// Types
export type SubscriptionPlan = typeof subscriptionPlans.$inferSelect;
export type NewSubscriptionPlan = typeof subscriptionPlans.$inferInsert;

export type Subscription = typeof subscriptions.$inferSelect;
export type NewSubscription = typeof subscriptions.$inferInsert;

export type Invoice = typeof invoices.$inferSelect;
export type NewInvoice = typeof invoices.$inferInsert;

export type UsageRecord = typeof usageRecords.$inferSelect;
export type NewUsageRecord = typeof usageRecords.$inferInsert;
