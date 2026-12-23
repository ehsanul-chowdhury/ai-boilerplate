import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from '../src/database/schema';
import { profiles } from '../src/database/schema';
import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';

dotenv.config();

/**
 * Sync Profiles Script
 *
 * Creates profiles for any Supabase auth users that don't have one yet.
 * Useful for users created before the profile trigger was set up.
 */

async function syncProfiles() {
  console.log('🔄 Starting profile sync...');

  const connectionString = process.env.DATABASE_URL;
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!connectionString || !supabaseUrl || !supabaseServiceKey) {
    throw new Error('Missing required environment variables');
  }

  const client = postgres(connectionString, { prepare: false });
  const db = drizzle(client, { schema });
  const supabase = createClient(supabaseUrl, supabaseServiceKey);

  try {
    // Get all users from Supabase Auth
    const { data: authUsers, error: authError } =
      await supabase.auth.admin.listUsers();

    if (authError) {
      throw authError;
    }

    console.log(`📊 Found ${authUsers.users.length} users in Supabase Auth`);

    // Get existing profiles
    const existingProfiles = await db.select().from(profiles);
    const existingProfileIds = new Set(existingProfiles.map((p) => p.id));

    console.log(`📊 Found ${existingProfiles.length} existing profiles`);

    // Find users without profiles
    const usersWithoutProfiles = authUsers.users.filter(
      (user) => !existingProfileIds.has(user.id),
    );

    if (usersWithoutProfiles.length === 0) {
      console.log('✅ All users already have profiles!');
      return;
    }

    console.log(
      `🔧 Creating profiles for ${usersWithoutProfiles.length} users...`,
    );

    // Create profiles for users that don't have one
    for (const user of usersWithoutProfiles) {
      try {
        await db.insert(profiles).values({
          id: user.id,
          email: user.email!,
          fullName: user.user_metadata?.full_name || null,
          avatarUrl: user.user_metadata?.avatar_url || null,
        });

        console.log(`  ✅ Created profile for: ${user.email}`);
      } catch (error) {
        console.error(
          `  ❌ Failed to create profile for ${user.email}:`,
          error,
        );
      }
    }

    console.log('\n🎉 Profile sync completed!');
  } catch (error) {
    console.error('❌ Sync failed:', error);
    throw error;
  } finally {
    await client.end();
  }
}

syncProfiles().catch((error) => {
  console.error(error);
  process.exit(1);
});
