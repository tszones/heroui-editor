import postgres from 'postgres';

const sql = postgres(process.env.DATABASE_URL ?? '');

await sql`
  create table if not exists comments (
    note_id text not null references notes (id) on delete cascade,
    id text not null,
    thread_id text not null,
    quote text not null,
    author text not null,
    content text not null,
    resolved boolean not null,
    created_at timestamptz not null,
    primary key (note_id, id)
  )
`;
await sql.end();
console.log('The comments table is ready.');
