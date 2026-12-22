'use server';

import type { SerializedEditorState } from 'heroui-editor/runtime';
import { revalidatePath } from 'next/cache';
import { saveNote } from '../../../lib/notes';

export async function saveNoteAction(
  id: string,
  content: SerializedEditorState,
  version: number
) {
  // Check here that the signed-in user may edit this note.
  const saved = await saveNote(id, content, version);
  if (saved) revalidatePath(`/notes/${id}`);
  return saved;
}
