import { Button } from '@heroui/react';
import { Editor } from 'heroui-editor';
import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  type LexicalEditor,
  type SerializedEditorState,
} from 'heroui-editor/runtime';
import { useState } from 'react';

import { useExampleActions } from './use-example-actions.ts';

function $seed() {
  $getRoot()
    .clear()
    .append(
      $createParagraphNode().append(
        $createTextNode(
          'Edit this note, save a snapshot, then make another change.'
        )
      )
    );
}

export default function ContentStateExample() {
  const actions = useExampleActions().contentState;
  const [editor, setEditor] = useState<LexicalEditor | null>(null);
  const [current, setCurrent] = useState<SerializedEditorState | null>(null);
  const [saved, setSaved] = useState<SerializedEditorState | null>(null);

  return (
    <div className="flex flex-col gap-3">
      <Editor
        seed={$seed}
        onEditorReady={(ready) => {
          setEditor(ready);
          setCurrent(ready.getEditorState().toJSON());
        }}
        onChange={setCurrent}
        className="h-56"
      />
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant="secondary"
          isDisabled={!current}
          onPress={() => setSaved(current)}
        >
          {actions.save}
        </Button>
        <Button
          size="sm"
          variant="secondary"
          isDisabled={!saved || !editor}
          onPress={() => {
            if (!saved || !editor) return;
            editor.setEditorState(
              editor.parseEditorState(JSON.stringify(saved))
            );
          }}
        >
          {actions.restore}
        </Button>
      </div>
      <section
        aria-label={actions.liveJson}
        className="rounded-lg border border-separator bg-surface px-4 py-3"
      >
        <p className="mb-2 text-xs text-muted">{actions.liveJson}</p>
        <pre
          className="max-h-40 overflow-auto font-mono text-xs leading-5"
          // biome-ignore lint/a11y/noNoninteractiveTabindex: It scrolls.
          tabIndex={0}
        >
          {JSON.stringify(current, null, 2)}
        </pre>
      </section>
    </div>
  );
}
