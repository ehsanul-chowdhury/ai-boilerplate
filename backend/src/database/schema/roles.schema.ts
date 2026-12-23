import {
  pgTable,
  uuid,
  varchar,
  text,
  jsonb,
  integer,
  boolean,
  timestamp,
  unique,
  index,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { organizations } from './organizations.schema';
import { organizationMemberships } from './memberships.schema';
import { profiles } from './profiles.schema';

/**
 * Role Tags - Categorization of roles
 */
export const roleTags = pgTable(
  'role_tags',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: varchar('name', { length: 100 }).notNull().unique(),
    priority: integer('priority').notNull().default(100),
    description: text('description'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    priorityIdx: index('idx_role_tags_priority').on(table.priority),
  }),
);

/**
 * CASL Rule structure
 */
export interface CaslRule {
  action: string | string[]; // 'read', 'create', 'update', 'delete', 'manage', 'list'
  subject: string; // 'Organization:Member', 'Billing:Subscription'
  conditions?: Record<string, any>; // MongoDB-style conditions
  fields?: string[]; // Field-level restrictions
  inverted?: boolean; // Prohibition rule
  reason?: string; // Reason for denial
}

/**
 * Roles - Dynamic permission containers
 */
export const roles = pgTable(
  'roles',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    organizationId: uuid('organization_id').references(() => organizations.id, {
      onDelete: 'cascade',
    }),
    roleTagId: uuid('role_tag_id')
      .notNull()
      .references(() => roleTags.id),
    label: varchar('label', { length: 255 }).notNull(),
    description: text('description'),
    rules: jsonb('rules').$type<CaslRule[]>().notNull().default([]),
    userLimit: integer('user_limit'),
    isSystem: boolean('is_system').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),

    // Soft delete
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
    deletedBy: uuid('deleted_by').references(() => profiles.id),
  },
  (table) => ({
    orgIdx: index('idx_roles_org').on(table.organizationId),
    tagIdx: index('idx_roles_tag').on(table.roleTagId),
    systemIdx: index('idx_roles_system').on(table.isSystem),
  }),
);

/**
 * Membership Roles - M2M between memberships and roles
 */
export const membershipRoles = pgTable(
  'membership_roles',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    membershipId: uuid('membership_id').notNull(),
    roleId: uuid('role_id')
      .notNull()
      .references(() => roles.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    membershipIdx: index('idx_membership_roles_membership').on(
      table.membershipId,
    ),
    roleIdx: index('idx_membership_roles_role').on(table.roleId),
    uniqueConstraint: unique().on(table.membershipId, table.roleId),
  }),
);

/**
 * Organization Role Tag Limits
 */
export const organizationRoleTags = pgTable(
  'organization_role_tags',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    organizationId: uuid('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'cascade' }),
    roleTagId: uuid('role_tag_id')
      .notNull()
      .references(() => roleTags.id),
    userLimit: integer('user_limit').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    orgIdx: index('idx_org_role_tags_org').on(table.organizationId),
    uniqueConstraint: unique().on(table.organizationId, table.roleTagId),
  }),
);

// Relations
export const roleTagsRelations = relations(roleTags, ({ many }) => ({
  roles: many(roles),
}));

export const rolesRelations = relations(roles, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [roles.organizationId],
    references: [organizations.id],
  }),
  roleTag: one(roleTags, {
    fields: [roles.roleTagId],
    references: [roleTags.id],
  }),
  membershipRoles: many(membershipRoles),
}));

export const membershipRolesRelations = relations(
  membershipRoles,
  ({ one }) => ({
    role: one(roles, {
      fields: [membershipRoles.roleId],
      references: [roles.id],
    }),
    membership: one(organizationMemberships, {
      fields: [membershipRoles.membershipId],
      references: [organizationMemberships.id],
    }),
  }),
);

// Types
export type RoleTag = typeof roleTags.$inferSelect;
export type Role = typeof roles.$inferSelect;
export type CaslMembershipRole = typeof membershipRoles.$inferSelect;
export type OrganizationRoleTag = typeof organizationRoleTags.$inferSelect;
