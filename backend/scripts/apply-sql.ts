import { readdirSync, readFileSync } from 'fs';
import { join } from 'path';
import postgres from 'postgres';
import * as dotenv from 'dotenv';

dotenv.config();

/**
 * Applies the hand-written SQL in drizzle/sql (RLS policies, triggers,
 * seed data) in filename order. Every file is idempotent, so this is safe to
 * re-run. Run after `drizzle-kit push` has created the tables.
 */
async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is not set');

  const dir = join(__dirname, '..', 'drizzle', 'sql');
  const files = readdirSync(dir)
    .filter((f) => f.endsWith('.sql'))
    .sort();

  const sql = postgres(url, { prepare: false, max: 1, onnotice: () => {} });
  try {
    for (const file of files) {
      process.stdout.write(`Applying ${file}... `);
      await sql.begin((tx) => tx.unsafe(readFileSync(join(dir, file), 'utf8')));
      console.log('done');
    }
  } finally {
    await sql.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
