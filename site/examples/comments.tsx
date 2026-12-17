import { Button } from '@heroui/react';
import { $convertFromMarkdownString } from '@lexical/markdown';
import { CommentsPanel, Editor, markdownTransformers } from 'heroui-editor';
import type { LexicalEditor, SerializedEditorState } from 'lexical';
import { useState } from 'react';

const STORAGE_KEY = 'heroui-editor-comments-example';

function readStoredState(): SerializedEditorState | null {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return parsed && typeof parsed === 'object'
      ? (parsed as SerializedEditorState)
      : null;
  } catch {
    return null;
  }
}

function saveState(state: SerializedEditorState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // The example still works without storage.
  }
}

function $seed() {
  $convertFromMarkdownString(
    [
      '## Launch notes',
      '',
      'The draft is ready for review.',
      '',
      'Select a few words, choose Comment in the floating toolbar, then reply or click a thread to jump to its highlight.',
      '',
      '- Draft the changelog',
      '- Share the release notes',
    ].join('\n'),
    markdownTransformers
  );
}

export default function CommentsExample() {
  const [editor, setEditor] = useState<LexicalEditor | null>(null);
  const [initial, setInitial] = useState<SerializedEditorState | null>(
    readStoredState
  );
  const [revision, setRevision] = useState(0);

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="grid min-w-0 gap-3 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <Editor
          key={revision}
          comments
          commentAuthor="Mina"
          seed={$seed}
          initialState={initial}
          onEditorReady={setEditor}
          onChange={saveState}
          ariaLabel="Document with comments"
          className="h-[28rem] min-w-0"
        />
        {editor ? (
          <CommentsPanel
            editor={editor}
            author="Mina"
            className="min-w-0 lg:max-h-[28rem] lg:overflow-y-auto"
          />
        ) : (
          <div className="min-h-24 rounded-xl border border-dashed border-separator" />
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted">
          Drafts and threads stay in this browser.
        </p>
        <Button
          size="sm"
          variant="ghost"
          className="h-7 rounded-md px-2 text-xs text-muted"
          onPress={() => {
            try {
              localStorage.removeItem(STORAGE_KEY);
            } catch {
              // Storage is optional.
            }
            setInitial(null);
            setRevision((value) => value + 1);
          }}
        >
          Reset example document
        </Button>
      </div>
    </div>
  );
}
