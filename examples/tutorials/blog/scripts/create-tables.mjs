import postgres from 'postgres';

const sql = postgres(process.env.DATABASE_URL ?? '');

await sql`
  create table if not exists posts (
    id integer generated always as identity primary key,
    title text not null default '',
    draft jsonb,
    published_title text,
    published jsonb,
    published_at timestamptz,
    updated_at timestamptz not null default now()
  )
`;
await sql`
  create table if not exists images (
    id uuid primary key default gen_random_uuid(),
    type text not null,
    bytes bytea not null
  )
`;
await sql.end();
console.log('The tables are ready.');
