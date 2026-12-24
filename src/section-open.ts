import { mergeRegister } from '@lexical/utils';
import {
  $getNodeByKey,
  $getSelection,
  $isRangeSelection,
  HISTORY_MERGE_TAG,
  HISTORY_PUSH_TAG,
  type LexicalEditor,
  type NodeKey,
  SKIP_DOM_SELECTION_TAG,
  SKIP_SCROLL_INTO_VIEW_TAG,
} from 'lexical';
import { useCallback, useSyncExternalStore } from 'react';
import { $readBlockLook } from './block-style-state.ts';
import { $closedAround } from './section-caret.ts';
import { $isSplitBlockNode, type SplitBlockNode } from './split-block.ts';
import { useEditorComposer } from './use-editor-instance.ts';

function sectionElement(editor: LexicalEditor, key: NodeKey) {
  const element = editor.getElementByKey(key);
  return element instanceof HTMLDetailsElement ? element : null;
}

/** Shows text in closed sections on the page and returns their keys. */
export function showSectionsAround(editor: LexicalEditor, key: NodeKey) {
  const closed = editor.getEditorState().read(() => {
    const node = $getNodeByKey(key);
    return node ? $closedAround(node).map((section) => section.getKey()) : [];
  });
  for (const section of closed) {
    const element = sectionElement(editor, section);
    if (element) element.open = true;
  }
  return closed;
}

/**
 * Opens closed sections and leaves the focus where it is, for a search field.
 * The section's own event would move it into the text.
 */
export function openSectionsAround(editor: LexicalEditor, key: NodeKey): void {
  const closed = showSectionsAround(editor, key);
  if (!closed.length || !editor.isEditable()) return;
  editor.update(
    () => {
      for (const section of closed) {
        const block = $getNodeByKey(section);
        if ($isSplitBlockNode(block)) block.setOpen(true);
      }
    },
    {
      tag: [
        HISTORY_MERGE_TAG,
        SKIP_DOM_SELECTION_TAG,
        SKIP_SCROLL_INTO_VIEW_TAG,
      ],
    }
  );
}

/** True while a collapsible section is open, also in a read-only document. */
export function useSectionOpen(blockKey: NodeKey): boolean {
  const editor = useEditorComposer();
  const read = () => sectionElement(editor, blockKey)?.open ?? true;
  const subscribe = useCallback(
    (notify: () => void) => {
      const element = sectionElement(editor, blockKey);
      const unregister = editor.registerUpdateListener(notify);
      if (!element) return unregister;
      element.addEventListener('toggle', notify);
      return () => {
        element.removeEventListener('toggle', notify);
        unregister();
      };
    },
    [editor, blockKey]
  );
  return useSyncExternalStore(subscribe, read, read);
}

/** Sections right before and after one, as long as they look the same. */
function $neighbours(section: SplitBlockNode): SplitBlockNode[] {
  const { style } = $readBlockLook(section);
  const found: SplitBlockNode[] = [];
  for (const step of ['getPreviousSibling', 'getNextSibling'] as const) {
    let next = section[step]();
    while (
      $isSplitBlockNode(next) &&
      next.getLayout() === 'collapsible' &&
      $readBlockLook(next).style === style
    ) {
      found.push(next);
      next = next[step]();
    }
  }
  return found;
}

/** A caret in text that closes moves to the title. */
export function $setSectionOpen(section: SplitBlockNode, open: boolean) {
  if (section.isOpen() === open) return;
  const selection = $getSelection();
  if (
    !open &&
    $isRangeSelection(selection) &&
    section.isParentOf(selection.anchor.getNode())
  )
    section.getFirstChild()?.selectEnd();
  section.setOpen(open);
}

/**
 * Opens or closes a section in one undo step. A reader opens it for
 * themselves; the document stays as it is.
 */
export function setSectionOpen(
  editor: LexicalEditor,
  key: NodeKey,
  open: boolean,
  { closeOthers = false }: { closeOthers?: boolean } = {}
): void {
  const $sections = () => {
    const section = $getNodeByKey(key);
    if (!$isSplitBlockNode(section)) return [];
    return open && closeOthers ? [section, ...$neighbours(section)] : [section];
  };
  if (!editor.isEditable()) {
    const keys = editor
      .getEditorState()
      .read(() => $sections().map((section) => section.getKey()));
    for (const item of keys) {
      const element = sectionElement(editor, item);
      if (element) element.open = item === key && open;
    }
    return;
  }
  editor.update(
    () => {
      for (const section of $sections())
        $setSectionOpen(section, section.getKey() === key && open);
    },
    {
      tag: [
        HISTORY_PUSH_TAG,
        SKIP_DOM_SELECTION_TAG,
        SKIP_SCROLL_INTO_VIEW_TAG,
      ],
    }
  );
}
