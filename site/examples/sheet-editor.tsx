'use client';

import { Button, Drawer } from '@heroui/react';
import { Editor } from 'heroui-editor';
import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  type LexicalEditor,
  type SerializedEditorState,
} from 'heroui-editor/runtime';
import { useRef, useState, useSyncExternalStore } from 'react';

const templateActions = {
  en: {
    editBrief: 'Edit brief',
    cancel: 'Cancel',
    saveChanges: 'Save changes',
    title: 'Reader research',
    drawerTitle: 'Project brief',
    editLabel: 'Edit project brief',
    savedLabel: 'Saved brief',
  },
  'zh-CN': {
    editBrief: '编辑简报',
    cancel: '取消',
    saveChanges: '保存更改',
    title: '读者调研',
    drawerTitle: '项目简报',
    editLabel: '编辑项目简报',
    savedLabel: '已保存的简报',
  },
} as const;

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
    .append(
      $createParagraphNode().append(
        $createTextNode(
          'Ask three readers to test the new search filters before Friday.'
        )
      )
    );
}

function saveBrief(
  draft: LexicalEditor | null,
  onSave: (state: SerializedEditorState) => void,
  close: () => void
) {
  if (!draft) return;
  onSave(draft.getEditorState().toJSON());
  close();
}

function BriefDrawer({
  saved,
  onSave,
}: {
  saved?: SerializedEditorState;
  onSave: (state: SerializedEditorState) => void;
}) {
  const actions = useTemplateActions();
  const [open, setOpen] = useState(false);
  const draft = useRef<LexicalEditor | null>(null);
  const save = () => saveBrief(draft.current, onSave, () => setOpen(false));

  return (
    <Drawer isOpen={open} onOpenChange={setOpen}>
      <Button size="sm" variant="secondary">
        {actions.editBrief}
      </Button>
      <Drawer.Backdrop>
        <Drawer.Content placement="right">
          <Drawer.Dialog className="w-screen max-w-xl">
            <Drawer.CloseTrigger />
            <Drawer.Header>
              <Drawer.Heading>{actions.drawerTitle}</Drawer.Heading>
            </Drawer.Header>
            <Drawer.Body>
              <Editor
                ariaLabel={actions.editLabel}
                className="h-[60dvh]"
                seed={$seed}
                initialState={saved}
                onEditorReady={(editor) => {
                  draft.current = editor;
                }}
              />
            </Drawer.Body>
            <Drawer.Footer>
              <Button variant="ghost" onPress={() => setOpen(false)}>
                {actions.cancel}
              </Button>
              <Button onPress={save}>{actions.saveChanges}</Button>
            </Drawer.Footer>
          </Drawer.Dialog>
        </Drawer.Content>
      </Drawer.Backdrop>
    </Drawer>
  );
}

export default function SheetEditor() {
  const actions = useTemplateActions();
  const [saved, setSaved] = useState<SerializedEditorState>();
  const [version, setVersion] = useState(0);
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-medium">{actions.title}</h3>
        <BriefDrawer
          saved={saved}
          onSave={(state) => {
            setSaved(state);
            setVersion((value) => value + 1);
          }}
        />
      </div>
      <Editor
        key={version}
        readOnly
        ariaLabel={actions.savedLabel}
        seed={$seed}
        initialState={saved}
        className="h-36"
      />
    </div>
  );
}
