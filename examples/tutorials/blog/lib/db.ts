import postgres from 'postgres';

const kept = globalThis as { sql?: postgres.Sql };

/** Next.js reloads this file while you edit. Keep one connection. */
export const sql =
  kept.sql ??
  // One connection is plenty for a blog, and the small database for trying it
  // out mixes up several. Poolers such as Supabase's cannot keep prepared
  // statements.
  postgres(process.env.DATABASE_URL ?? '', { max: 1, prepare: false });
kept.sql = sql;
