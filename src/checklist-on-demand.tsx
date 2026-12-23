import { ListNode } from '@lexical/list';
import { $getNodeByKey, type LexicalEditor } from 'lexical';
import { useCallback, useSyncExternalStore } from 'react';
import { demandPart } from './demand-part.tsx';
import { documentParts } from './document-parts-store.ts';
import { useEditorComposer } from './use-editor-instance.ts';

const ChecklistCheckboxLayer = demandPart(
  documentParts,
  (all) => all.ChecklistCheckboxLayer,
  { quiet: true }
);

/** Editors that have shown a checklist. */
const shown = new WeakSet<LexicalEditor>();

const $isChecklist = (key: string) => {
  const list = $getNodeByKey(key);
  return list instanceof ListNode && list.getListType() === 'check';
};

/** Comes with the first checklist. Until then the style sheet draws the boxes. */
export function ChecklistLayer() {
  const editor = useEditorComposer();
  const subscribe = useCallback(
    (notify: () => void) =>
      editor.registerMutationListener(ListNode, (changes) => {
        if (shown.has(editor)) return;
        const keys = [...changes.keys()];
        if (!editor.getEditorState().read(() => keys.some($isChecklist)))
          return;
        shown.add(editor);
        notify();
      }),
    [editor]
  );
  const isShown = useSyncExternalStore(
    subscribe,
    () => shown.has(editor),
    () => false
  );
  return isShown ? <ChecklistCheckboxLayer /> : null;
}
