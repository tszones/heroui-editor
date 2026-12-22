import type { SerializedEditorState } from 'heroui-editor/runtime';
import { sql } from './db';

export type Note = { content: SerializedEditorState; version: number };

export async function getNote(id: string): Promise<Note | undefined> {
  const [note] = await sql<Note[]>`
    select content, version from notes where id = ${id}
  `;
  return note;
}

/**
 * Saves only when the stored note still has `version`. Returns the new version,
 * or undefined when somebody else saved first.
 */
export async function saveNote(
  id: string,
  content: SerializedEditorState,
  version: number
): Promise<number | undefined> {
  const [saved] = await sql<{ version: number }[]>`
    insert into notes (id, content)
    values (${id}, ${JSON.stringify(content)}::text::jsonb)
    on conflict (id) do update
      set content = excluded.content,
          version = notes.version + 1,
          updated_at = now()
      where notes.version = ${version}
    returning version
  `;
  return saved?.version;
}
