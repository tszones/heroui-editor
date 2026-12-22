import postgres from 'postgres';

const sql = postgres(process.env.DATABASE_URL ?? '');

await sql`
  create table if not exists notes (
    id text primary key,
    content jsonb not null,
    version integer not null default 1,
    updated_at timestamptz not null default now()
  )
`;
await sql.end();
console.log('The notes table is ready.');
