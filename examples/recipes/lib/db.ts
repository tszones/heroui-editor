import postgres from 'postgres';

const kept = globalThis as { sql?: postgres.Sql };

/** Next.js reloads this file while you edit. Keep one set of connections. */
export const sql =
  kept.sql ??
  // Connection poolers such as Supabase's cannot keep prepared statements.
  postgres(process.env.DATABASE_URL ?? '', { prepare: false });
kept.sql = sql;
