import type { SerializedEditorState } from 'heroui-editor/runtime';
import { sql } from './db';
import { readComments, type SavedComment } from './read-comments';

/** Makes the table match the document. Returns the comments that are new. */
export async function saveComments(
  noteId: string,
  content: SerializedEditorState
): Promise<SavedComment[]> {
  const comments = readComments(content);
  return sql.begin(async (sql) => {
    const before = await sql<{ id: string }[]>`
      delete from comments where note_id = ${noteId} returning id
    `;
    for (const comment of comments)
      await sql`insert into comments ${sql({ ...comment, note_id: noteId })}`;
    const known = new Set(before.map(({ id }) => id));
    return comments.filter(({ id }) => !known.has(id));
  });
}

/** The latest open comments of all notes. */
export function getOpenComments() {
  return sql<(SavedComment & { note_id: string })[]>`
    select * from comments where not resolved
    order by created_at desc limit 50
  `;
}
