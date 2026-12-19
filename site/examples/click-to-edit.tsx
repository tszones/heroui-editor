'use client';

import { Button } from '@heroui/react';
import { Editor } from 'heroui-editor';
import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  type LexicalEditor,
} from 'heroui-editor/runtime';
import { useRef, useState, useSyncExternalStore } from 'react';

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

function subscribeTemplateLocale(onStoreChange: () => void) {
  if (
    typeof document === 'undefined' ||
    typeof MutationObserver === 'undefined'
  )
    return () => {};
  const observer = new MutationObserver(onStoreChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['lang'],
  });
  return () => observer.disconnect();
}

function templateLocale() {
  const lang =
    typeof document === 'undefined' ? '' : document.documentElement.lang;
  return lang.toLowerCase().startsWith('zh') ? 'zh-CN' : 'en';
}

function useTemplateActions() {
  return templateActions[
    useSyncExternalStore(
      subscribeTemplateLocale,
      templateLocale,
      templateLocale
    )
  ];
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
        ariaLabel={actions.editorLabel}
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
