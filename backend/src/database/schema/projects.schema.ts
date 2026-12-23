import {
  pgTable,
  uuid,
  text,
  timestamp,
  pgEnum,
  index,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { organizations } from './organizations.schema';
import { profiles } from './profiles.schema';

/**
 * Project status enum
 */
export const projectStatusEnum = pgEnum('project_status', [
  'active',
  'completed',
  'archived',
]);

/**
 * Task status enum
 */
export const taskStatusEnum = pgEnum('task_status', [
  'todo',
  'in_progress',
  'done',
]);

/**
 * Task priority enum
 */
export const taskPriorityEnum = pgEnum('task_priority', [
  'low',
  'medium',
  'high',
]);

/**
 * Projects table
 * Example entity demonstrating multi-tenancy, CRUD, and soft delete
 */
export const projects = pgTable(
  'projects',
  {
    id: uuid('id').primaryKey().defaultRandom().notNull(),

    organizationId: uuid('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'cascade' }),

    name: text('name').notNull(),

    description: text('description'),

    status: projectStatusEnum('status').default('active').notNull(),

    // Who created this project
    createdBy: uuid('created_by')
      .notNull()
      .references(() => profiles.id),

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
    orgIdx: index('idx_projects_org').on(table.organizationId),
    statusIdx: index('idx_projects_status').on(table.status),
    createdByIdx: index('idx_projects_created_by').on(table.createdBy),
  }),
);

/**
 * Tasks table
 * Belongs to a project, demonstrates nested resources
 */
export const tasks = pgTable(
  'tasks',
  {
    id: uuid('id').primaryKey().defaultRandom().notNull(),

    projectId: uuid('project_id')
      .notNull()
      .references(() => projects.id, { onDelete: 'cascade' }),

    title: text('title').notNull(),

    description: text('description'),

    status: taskStatusEnum('status').default('todo').notNull(),

    priority: taskPriorityEnum('priority').default('medium').notNull(),

    // Optional: who is assigned to this task
    assignedTo: uuid('assigned_to').references(() => profiles.id),

    // Who created this task
    createdBy: uuid('created_by')
      .notNull()
      .references(() => profiles.id),

    // Optional due date
    dueDate: timestamp('due_date', { withTimezone: true }),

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
    projectIdx: index('idx_tasks_project').on(table.projectId),
    statusIdx: index('idx_tasks_status').on(table.status),
    assignedToIdx: index('idx_tasks_assigned_to').on(table.assignedTo),
    dueDateIdx: index('idx_tasks_due_date').on(table.dueDate),
  }),
);

// Relations
export const projectsRelations = relations(projects, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [projects.organizationId],
    references: [organizations.id],
  }),
  creator: one(profiles, {
    fields: [projects.createdBy],
    references: [profiles.id],
  }),
  tasks: many(tasks),
}));

export const tasksRelations = relations(tasks, ({ one }) => ({
  project: one(projects, {
    fields: [tasks.projectId],
    references: [projects.id],
  }),
  assignee: one(profiles, {
    fields: [tasks.assignedTo],
    references: [profiles.id],
    relationName: 'assignee',
  }),
  creator: one(profiles, {
    fields: [tasks.createdBy],
    references: [profiles.id],
    relationName: 'creator',
  }),
}));

// Types
export type Project = typeof projects.$inferSelect;
export type NewProject = typeof projects.$inferInsert;
export type ProjectStatus = (typeof projectStatusEnum.enumValues)[number];

export type Task = typeof tasks.$inferSelect;
export type NewTask = typeof tasks.$inferInsert;
export type TaskStatus = (typeof taskStatusEnum.enumValues)[number];
export type TaskPriority = (typeof taskPriorityEnum.enumValues)[number];
