'use client';

import { Button, useLocale } from '@heroui/react';
import { Editor } from 'heroui-editor';
import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  type LexicalEditor,
} from 'heroui-editor/runtime';
import { useRef, useState } from 'react';

const templateActions = {
  en: {
    edit: 'Edit',
    cancel: 'Cancel',
    save: 'Save',
    empty: 'Add a note',
    editorLabel: 'Note',
  },
  'zh-CN': {
    edit: '编辑',
    cancel: '取消',
    save: '保存',
    empty: '添加备注',
    editorLabel: '备注',
  },
} as const;

const initialText = 'Bring the paperback edition to book club on Thursday.';

function useTemplateActions() {
  const { locale } = useLocale();
  return templateActions[locale.startsWith('zh') ? 'zh-CN' : 'en'];
}

function $seed() {
  $getRoot()
    .clear()
    .append($createParagraphNode().append($createTextNode(initialText)));
}

function snapshot(editor: LexicalEditor, emptyLabel: string) {
  const state = editor.getEditorState();
  const summary = state.read(() => $getRoot().getTextContent().trim());
  return { document: state.toJSON(), summary: summary || emptyLabel };
}

export default function ClickToEdit() {
  const actions = useTemplateActions();
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState<ReturnType<typeof snapshot>>();
  const editor = useRef<LexicalEditor | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  function finish(save: boolean) {
    if (save && editor.current)
      setSaved(snapshot(editor.current, actions.empty));
    setEditing(false);
    requestAnimationFrame(() => trigger.current?.focus());
  }

  return editing ? (
    <div className="space-y-3">
      <Editor
        aria-label={actions.editorLabel}
        className="h-40"
        toolbar={false}
        seed={$seed}
        defaultValue={saved?.document}
        onEditorReady={(instance) => {
          editor.current = instance;
          requestAnimationFrame(() => instance.focus());
        }}
      />
      <div className="flex justify-end gap-2">
        <Button size="sm" variant="ghost" onPress={() => finish(false)}>
          {actions.cancel}
        </Button>
        <Button size="sm" onPress={() => finish(true)}>
          {actions.save}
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
      <span className="text-sm text-muted">{actions.edit}</span>
    </Button>
  );
}
