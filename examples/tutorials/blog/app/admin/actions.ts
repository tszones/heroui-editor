'use server';

import type { SerializedEditorState } from 'heroui-editor/runtime';
import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { isAdmin } from '../../lib/admin';
import { createDraft, publishDraft, saveDraft } from '../../lib/posts';

/** Actions can be called from any address, so each one checks again. */
async function checkAdmin() {
  if (!isAdmin((await headers()).get('authorization')))
    throw new Error('Sign in first.');
}

export async function newPost() {
  await checkAdmin();
  redirect(`/admin/${await createDraft()}`);
}

export async function savePost(
  id: number,
  title: string,
  draft: SerializedEditorState
) {
  await checkAdmin();
  await saveDraft(id, title.trim(), draft);
  // Without this, the Back button shows the text from before the changes.
  revalidatePath('/admin', 'layout');
}

export async function publishPost(
  id: number,
  title: string,
  draft: SerializedEditorState
) {
  await checkAdmin();
  await saveDraft(id, title.trim(), draft);
  await publishDraft(id);
  revalidatePath('/', 'layout');
}
