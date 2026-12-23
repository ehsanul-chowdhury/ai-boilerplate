import {
  index,
  pgEnum,
  pgTable,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { organizations } from './organizations.schema';
import { membershipRoles } from './roles.schema';
import { profiles } from './profiles.schema';

/**
 * Membership role enum
 * owner: Full control, can delete org
 * admin: Can manage members and settings
 * member: Basic access
 */
export const membershipRoleEnum = pgEnum('membership_role', [
  'owner',
  'admin',
  'member',
]);

/**
 * Organization Memberships - links users to organizations
 * Defines user's role within an organization
 */
export const organizationMemberships = pgTable(
  'organization_memberships',
  {
    id: uuid('id').primaryKey().defaultRandom().notNull(),

    organizationId: uuid('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'cascade' }),

    userId: uuid('user_id').notNull(),
    // References auth.users(id)

    role: membershipRoleEnum('role').default('member').notNull(),
    // Note: role is kept for backward compatibility and quick UI display
    // Actual permissions are managed via membership_roles table (CASL)

    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),

    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .notNull(),

    // Soft delete
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
    deletedBy: uuid('deleted_by').references(() => profiles.id),
  },
  (table) => ({
    // Ensure one membership per user per org
    uniqueOrgUser: unique().on(table.organizationId, table.userId),
    userIdx: index('idx_memberships_user_id').on(table.userId),
  }),
);

// Relations
export const organizationMembershipsRelations = relations(
  organizationMemberships,
  ({ one, many }) => ({
    organization: one(organizations, {
      fields: [organizationMemberships.organizationId],
      references: [organizations.id],
    }),
    membershipRoles: many(membershipRoles),
  }),
);

export type OrganizationMembership =
  typeof organizationMemberships.$inferSelect;
export type NewOrganizationMembership =
  typeof organizationMemberships.$inferInsert;
export type MembershipRole = (typeof membershipRoleEnum.enumValues)[number];
