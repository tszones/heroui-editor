import {
  $getNodeByKey,
  HISTORY_PUSH_TAG,
  type NodeKey,
  SKIP_DOM_SELECTION_TAG,
} from 'lexical';
import { useCallback, useRef, useSyncExternalStore } from 'react';
import { $addCodePart } from './code-group-add.ts';
import { $codeParts, $isCodeGroupNode } from './code-group-node.ts';
import { $tabs, type CodeTab, listeners, showPart } from './code-tabs.ts';
import { useEditorComposer } from './use-editor-instance.ts';

/** The code blocks of a group, for a header that switches between them. */
export function useCodeTabs(groupKey: NodeKey) {
  const editor = useEditorComposer();
  const cache = useRef<{ id: string; tabs: CodeTab[] }>({ id: '', tabs: [] });
  const read = useCallback(() => {
    const tabs = editor.getEditorState().read(() => $tabs(editor, groupKey));
    const id = JSON.stringify(tabs);
    if (cache.current.id !== id) cache.current = { id, tabs };
    return cache.current.tabs;
  }, [editor, groupKey]);
  const subscribe = useCallback(
    (notify: () => void) => {
      const own = listeners.get(editor) ?? new Set();
      listeners.set(editor, own.add(notify));
      const stop = editor.registerUpdateListener(notify);
      return () => {
        own.delete(notify);
        stop();
      };
    },
    [editor]
  );
  const tabs = useSyncExternalStore(subscribe, read, read);
  const select = (key: NodeKey) => {
    showPart(editor, groupKey, key);
    if (!editor.isEditable()) return;
    editor.update(
      () => {
        const part = $getNodeByKey(key);
        if (part) part.selectStart();
      },
      { tag: SKIP_DOM_SELECTION_TAG }
    );
  };
  const add = () =>
    editor.update(
      () => {
        const group = $getNodeByKey(groupKey);
        if ($isCodeGroupNode(group)) $addCodePart(group).selectStart();
      },
      { tag: HISTORY_PUSH_TAG }
    );
  const remove = (key: NodeKey) =>
    editor.update(
      () => {
        const group = $getNodeByKey(groupKey);
        if (!$isCodeGroupNode(group)) return;
        const parts = $codeParts(group);
        const index = parts.findIndex((part) => part.getKey() === key);
        const next = parts[index + 1] ?? parts[index - 1];
        if (index < 0 || !next) return;
        next.selectStart();
        parts[index].remove();
      },
      { tag: HISTORY_PUSH_TAG }
    );
  return { tabs, select, add, remove };
}
