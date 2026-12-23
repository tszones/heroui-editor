import type { SerializedEditorState } from 'heroui-editor/runtime';
import { connection } from 'next/server';
import { sql } from './db';

/** What the author sees and changes. */
export type Draft = {
  id: number;
  title: string;
  draft: SerializedEditorState | null;
  published_at: Date | null;
  updated_at: Date;
};

/** What readers see: the draft as it was when somebody pressed Publish. */
export type Post = {
  id: number;
  title: string;
  content: SerializedEditorState;
  published_at: Date;
};

export async function listDrafts() {
  await connection(); // Ask on every visit, not once during the build.
  return sql<Omit<Draft, 'draft'>[]>`
    select id, title, published_at, updated_at
    from posts order by updated_at desc
  `;
}

export async function getDraft(id: number): Promise<Draft | undefined> {
  const [draft] = await sql<Draft[]>`
    select id, title, draft, published_at, updated_at
    from posts where id = ${id}
  `;
  return draft;
}

export async function createDraft(): Promise<number> {
  const [{ id }] = await sql<{ id: number }[]>`
    insert into posts default values returning id
  `;
  return id;
}

export async function saveDraft(
  id: number,
  title: string,
  draft: SerializedEditorState
) {
  await sql`
    update posts
    set title = ${title},
        draft = ${JSON.stringify(draft)}::text::jsonb,
        updated_at = now()
    where id = ${id}
  `;
}

/** Copies the draft to the columns that readers see. */
export async function publishDraft(id: number) {
  await sql`
    update posts
    set published_title = title,
        published = draft,
        published_at = coalesce(published_at, now())
    where id = ${id} and draft is not null
  `;
}

export async function listPosts() {
  await connection();
  return sql<Post[]>`
    select id, published_title as title, published as content, published_at
    from posts where published is not null
    order by published_at desc limit 50
  `;
}

export async function getPost(id: number): Promise<Post | undefined> {
  const [post] = await sql<Post[]>`
    select id, published_title as title, published as content, published_at
    from posts where id = ${id} and published is not null
  `;
  return post;
}

/** "/posts/12-our-first-week". Only the number counts, so titles may change. */
export function postPath({ id, title }: { id: number; title: string }) {
  const words = title.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
  return encodeURI(`/posts/${[id, ...words].join('-')}`);
}

/** The number at the start of an address, or 0, which no post has. */
export function postId(address: string): number {
  return Number(/^\d{1,9}/.exec(address)?.[0] ?? 0);
}
