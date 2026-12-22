'use client';

import { Button } from '@heroui/react';
import { Editor } from 'heroui-editor';
import type { SerializedEditorState } from 'heroui-editor/runtime';
import { useRef, useState } from 'react';

const english = {
  note: 'Note',
  placeholder: 'Write something',
  save: 'Save',
  saved: 'Saved',
  edited: 'Unsaved changes',
  saving: 'Saving…',
  failed: 'Not saved. Check your connection and try again.',
  conflict:
    'Somebody else saved this note. Copy your text, then reload to see theirs.',
};

type Status =
  | 'unchanged'
  | 'saved'
  | 'edited'
  | 'saving'
  | 'failed'
  | 'conflict';

export function NoteEditor({
  content,
  version,
  save,
  labels = english,
}: {
  content?: SerializedEditorState;
  version: number;
  /** Returns the new version, or undefined when the note changed meanwhile. */
  save: (
    content: SerializedEditorState,
    version: number
  ) => Promise<number | undefined>;
  labels?: typeof english;
}) {
  const latest = useRef(content);
  const savedVersion = useRef(version);
  const [status, setStatus] = useState<Status>('unchanged');

  async function handleSave() {
    const sent = latest.current;
    if (!sent) return;
    setStatus('saving');
    try {
      const next = await save(sent, savedVersion.current);
      if (next) savedVersion.current = next;
      if (!next) setStatus('conflict');
      else setStatus(latest.current === sent ? 'saved' : 'edited');
    } catch {
      setStatus('failed');
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <Editor
        aria-label={labels.note}
        placeholder={labels.placeholder}
        className="h-96"
        defaultValue={content}
        onChange={(state) => {
          latest.current = state;
          setStatus('edited');
        }}
      />
      <div className="flex items-center gap-3">
        <Button
          onPress={handleSave}
          isDisabled={status === 'unchanged' || status === 'saving'}
        >
          {labels.save}
        </Button>
        <output className="text-sm text-muted">
          {status === 'unchanged' ? null : labels[status]}
        </output>
      </div>
    </div>
  );
}
