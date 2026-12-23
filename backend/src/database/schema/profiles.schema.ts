import { index, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

/**
 * Profiles table - extends Supabase auth.users
 * Automatically created via trigger when new user signs up
 */
export const profiles = pgTable(
  'profiles',
  {
    // References auth.users(id) - FK enforced in database via SQL migration
    id: uuid('id').primaryKey().notNull(),

    email: text('email').notNull(),

    fullName: text('full_name'),

    avatarUrl: text('avatar_url'),

    bio: text('bio'),

    website: text('website'),

    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),

    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .notNull(),

    deletedAt: timestamp('deleted_at', { withTimezone: true }),

    deletedBy: uuid('deleted_by'),
  },
  (table) => ({
    emailIdx: index('idx_profiles_email').on(table.email),
  }),
);

export type Profile = typeof profiles.$inferSelect;
export type NewProfile = typeof profiles.$inferInsert;
