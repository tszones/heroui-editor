'use client';

import { Button, Input, TextField } from '@heroui/react';
import {
  Editor,
  type EditorProps,
  exportText,
  proposeEdits,
  SuggestionsPanel,
} from 'heroui-editor';
import type { LexicalEditor } from 'heroui-editor/runtime';
import { type FormEvent, useRef, useState } from 'react';
import { askForEdits } from '../lib/ask-for-edits';

const english = {
  text: 'Text',
  placeholder: 'Write or paste something',
  wish: 'What should change?',
  example: 'Fix mistakes and make it shorter',
  ask: 'Suggest changes',
  stop: 'Stop',
  working: 'Reading your text…',
  nothing: 'No changes suggested.',
  failed: 'The model did not answer. Try again.',
};

/** Takes everything that `Editor` takes, such as `onChange`. */
export function AiEditor({
  ask = askForEdits,
  labels = english,
  ...editorProps
}: Omit<EditorProps, 'onEditorReady'> & {
  ask?: typeof askForEdits;
  labels?: typeof english;
}) {
  const [editor, setEditor] = useState<LexicalEditor | null>(null);
  const [status, setStatus] = useState<
    'ready' | 'working' | 'nothing' | 'failed'
  >('ready');
  const running = useRef<AbortController | null>(null);

  async function handleAsk(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editor) return;
    const wish = String(new FormData(event.currentTarget).get('wish'));
    const controller = new AbortController();
    const { signal } = controller;
    running.current = controller;
    let found = 0;
    setStatus('working');
    try {
      for await (const edit of ask(exportText(editor), wish, signal))
        found += proposeEdits(editor, [edit]).length;
      setStatus(found ? 'ready' : 'nothing');
    } catch {
      setStatus(signal.aborted ? 'ready' : 'failed');
    }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <div className="flex min-w-0 flex-col gap-3">
        <Editor
          aria-label={labels.text}
          placeholder={labels.placeholder}
          className="h-96"
          {...editorProps}
          onEditorReady={setEditor}
        />
        <form onSubmit={handleAsk} className="flex gap-2">
          <TextField
            name="wish"
            aria-label={labels.wish}
            defaultValue={labels.example}
            isRequired
            className="min-w-0 flex-1"
          >
            <Input />
          </TextField>
          {status === 'working' ? (
            <Button
              variant="secondary"
              onPress={() => running.current?.abort()}
            >
              {labels.stop}
            </Button>
          ) : (
            <Button type="submit">{labels.ask}</Button>
          )}
        </form>
        <output className="min-h-5 text-sm text-muted">
          {status === 'ready' ? null : labels[status]}
        </output>
      </div>
      {editor ? <SuggestionsPanel editor={editor} /> : null}
    </div>
  );
}
