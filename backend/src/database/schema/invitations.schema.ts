import {
  index,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';
import { organizations } from './organizations.schema';
import { membershipRoleEnum } from './memberships.schema';

/**
 * Organization Invitations
 * Allow admins/owners to invite new members via email
 */
export const organizationInvitations = pgTable(
  'organization_invitations',
  {
    id: uuid('id').primaryKey().defaultRandom().notNull(),

    organizationId: uuid('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'cascade' }),

    email: text('email').notNull(),

    role: membershipRoleEnum('role').default('member').notNull(),

    // References auth.users(id)
    invitedBy: uuid('invited_by').notNull(),

    // Unique token for accepting invitation
    token: text('token').unique().notNull(),

    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),

    acceptedAt: timestamp('accepted_at', { withTimezone: true }),

    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => ({
    // One pending invitation per email per org
    uniqueOrgEmail: unique().on(table.organizationId, table.email),
    emailIdx: index('idx_invitations_email').on(table.email),
  }),
);

export type OrganizationInvitation =
  typeof organizationInvitations.$inferSelect;
export type NewOrganizationInvitation =
  typeof organizationInvitations.$inferInsert;
