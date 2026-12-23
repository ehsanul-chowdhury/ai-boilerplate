import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';

/**
 * Drizzle Database Provider
 * Creates connection to PostgreSQL/Supabase with Drizzle ORM
 */

export const DRIZZLE_TOKEN = 'DRIZZLE_CONNECTION';

export const drizzleProvider = {
  provide: DRIZZLE_TOKEN,
  useFactory: async () => {
    const connectionString = process.env.DATABASE_URL;

    if (!connectionString) {
      throw new Error('DATABASE_URL is not defined');
    }

    // Create postgres connection
    // prepare: false is required for Supabase connection pooling
    const client = postgres(connectionString, {
      prepare: false,
      max: 10,
    });

    // Create drizzle instance with schema
    return drizzle(client, { schema });
  },
};

export type DrizzleDB = ReturnType<typeof drizzle<typeof schema>>;
