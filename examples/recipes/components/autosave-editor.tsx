'use client';

import { Button } from '@heroui/react';
import { Editor, type EditorProps } from 'heroui-editor';
import { useState, useSyncExternalStore } from 'react';
import { createAutosave } from '../lib/autosave';
import type { Note } from '../lib/notes';
import { newestNote, sendNote } from '../lib/send-note';

const english = {
  note: 'Note',
  placeholder: 'Write something',
  saved: 'Saved',
  waiting: 'Saving…',
  saving: 'Saving…',
  failed: 'Not saved yet. Trying again…',
  conflict: 'This note was changed somewhere else.',
  takeTheirs: 'Open the other version',
  keepMine: 'Keep this one',
};

export function AutosaveEditor({
  id,
  note,
  send = sendNote,
  labels = english,
  ...editorProps
}: Omit<EditorProps, 'defaultValue' | 'onChange'> & {
  id: string;
  /** Without `content` for a note that nobody saved yet. */
  note: Partial<Note>;
  send?: typeof sendNote;
  labels?: typeof english;
}) {
  const [opened, setOpened] = useState(() => newestNote(id, note));
  const [autosave] = useState(() =>
    createAutosave(opened.version ?? 0, (next) => send(id, next))
  );
  const { status, theirs } = useSyncExternalStore(
    autosave.subscribe,
    autosave.getState,
    autosave.getState
  );

  return (
    <div className="flex flex-col gap-3">
      <Editor
        key={opened.version}
        aria-label={labels.note}
        placeholder={labels.placeholder}
        className="h-96"
        {...editorProps}
        defaultValue={opened.content}
        onChange={autosave.change}
      />
      <div className="flex min-h-9 flex-wrap items-center gap-3">
        <output className="text-sm text-muted">
          {status === 'unchanged' ? null : labels[status]}
        </output>
        {theirs ? (
          <>
            <Button
              size="sm"
              onPress={() => {
                setOpened(theirs);
                autosave.takeTheirs();
              }}
            >
              {labels.takeTheirs}
            </Button>
            <Button size="sm" variant="secondary" onPress={autosave.keepMine}>
              {labels.keepMine}
            </Button>
          </>
        ) : null}
      </div>
    </div>
  );
}
