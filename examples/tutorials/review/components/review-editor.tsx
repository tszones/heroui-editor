'use client';

import { Button } from '@heroui/react';
import { CommentsPanel, Editor, SuggestionsPanel } from 'heroui-editor';
import type { LexicalEditor } from 'heroui-editor/runtime';
import { useState } from 'react';
import { saveDocument } from '../app/actions';
import type { Saved } from '../lib/document';
import { ReviewToolbar } from './review-toolbar';

export function ReviewEditor({
  person,
  saved,
}: {
  person: { name: string; writes: boolean };
  saved: Saved;
}) {
  const [editor, setEditor] = useState<LexicalEditor | null>(null);
  const [version, setVersion] = useState(saved.version);
  const [note, setNote] = useState('');

  async function handleSave() {
    if (!editor) return;
    setNote('Saving…');
    try {
      const content = editor.getEditorState().toJSON();
      const next = await saveDocument({ content, version });
      if (next) setVersion(next);
      setNote(
        next ? 'Saved' : 'Somebody else saved first. Reload to see their text.'
      );
    } catch {
      setNote('Not saved. Try again.');
    }
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="flex min-w-0 flex-col gap-3">
        <Editor
          aria-label="Document"
          className="min-h-96"
          defaultValue={saved.content}
          comments
          commentAuthor={person.name}
          // The person who only reviews gets two buttons instead of all tools.
          toolbar={person.writes}
          selectionToolbar={person.writes ? undefined : <ReviewToolbar />}
          onChange={() => setNote('Not saved yet')}
          onEditorReady={setEditor}
        />
        <div className="flex items-center gap-3">
          <Button onPress={handleSave}>Save</Button>
          <output className="text-sm text-muted">{note}</output>
        </div>
      </div>
      {editor ? (
        <aside className="flex flex-col gap-6">
          {person.writes ? <SuggestionsPanel editor={editor} /> : null}
          <CommentsPanel editor={editor} author={person.name} />
        </aside>
      ) : null}
    </div>
  );
}
