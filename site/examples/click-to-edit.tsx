'use client';

import { Button } from '@heroui/react';
import { Editor } from 'heroui-editor';
import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  type LexicalEditor,
} from 'heroui-editor/runtime';
import { useRef, useState } from 'react';

const initialText = 'Bring the paperback edition to book club on Thursday.';

function $seed() {
  $getRoot()
    .clear()
    .append($createParagraphNode().append($createTextNode(initialText)));
}

function snapshot(editor: LexicalEditor) {
  const state = editor.getEditorState();
  const summary = state.read(() => $getRoot().getTextContent().trim());
  return { document: state.toJSON(), summary: summary || 'Add a note' };
}

export default function ClickToEdit() {
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState<ReturnType<typeof snapshot>>();
  const editor = useRef<LexicalEditor | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  function finish(save: boolean) {
    if (save && editor.current) setSaved(snapshot(editor.current));
    setEditing(false);
    requestAnimationFrame(() => trigger.current?.focus());
  }

  return editing ? (
    <div className="space-y-3">
      <Editor
        ariaLabel="Note"
        className="h-40"
        toolbar={false}
        seed={$seed}
        initialState={saved?.document}
        onEditorReady={(instance) => {
          editor.current = instance;
          requestAnimationFrame(() => instance.focus());
        }}
      />
      <div className="flex justify-end gap-2">
        <Button size="sm" variant="ghost" onPress={() => finish(false)}>
          Cancel
        </Button>
        <Button size="sm" onPress={() => finish(true)}>
          Save
        </Button>
      </div>
    </div>
  ) : (
    <Button
      ref={trigger}
      variant="ghost"
      className="h-auto w-full justify-between gap-4 whitespace-normal p-4 text-left"
      onPress={() => setEditing(true)}
    >
      <span className="line-clamp-3 break-words text-base font-normal">
        {saved?.summary ?? initialText}
      </span>
      <span className="text-sm text-muted">Edit</span>
    </Button>
  );
}
