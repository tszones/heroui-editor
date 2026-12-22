'use client';

import { CommentsPanel } from 'heroui-editor';
import type { LexicalEditor } from 'heroui-editor/runtime';
import { type ComponentProps, useState } from 'react';
import { sendNote } from '../lib/send-note';
import { AutosaveEditor } from './autosave-editor';

const sendReview: typeof sendNote = (id, note) =>
  sendNote(id, note, '/api/reviews');

/** The editor from the autosave recipe, with the comments next to it. */
export function ReviewEditor({
  author,
  ...props
}: ComponentProps<typeof AutosaveEditor> & {
  /** Signs new comments and replies. */
  author: string;
}) {
  const [editor, setEditor] = useState<LexicalEditor | null>(null);
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <div className="min-w-0">
        <AutosaveEditor
          send={sendReview}
          {...props}
          comments
          commentAuthor={author}
          onEditorReady={setEditor}
        />
      </div>
      {editor ? <CommentsPanel editor={editor} author={author} /> : null}
    </div>
  );
}
