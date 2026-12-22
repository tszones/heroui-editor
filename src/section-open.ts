import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { mergeRegister } from '@lexical/utils';
import {
  $getNodeByKey,
  $getSelection,
  $isRangeSelection,
  HISTORY_PUSH_TAG,
  type LexicalEditor,
  type NodeKey,
  SKIP_DOM_SELECTION_TAG,
  SKIP_SCROLL_INTO_VIEW_TAG,
} from 'lexical';
import { useCallback, useSyncExternalStore } from 'react';
import { $readBlockLook } from './block-style-state.ts';
import { $isSplitBlockNode, type SplitBlockNode } from './split-block.ts';

function sectionElement(editor: LexicalEditor, key: NodeKey) {
  const element = editor.getElementByKey(key);
  return element instanceof HTMLDetailsElement ? element : null;
}

/** True while a collapsible section is open, also in a read-only document. */
export function useSectionOpen(blockKey: NodeKey): boolean {
  const [editor] = useLexicalComposerContext();
  const read = () => sectionElement(editor, blockKey)?.open ?? true;
  const subscribe = useCallback(
    (notify: () => void) => {
      const element = sectionElement(editor, blockKey);
      element?.addEventListener('toggle', notify);
      return mergeRegister(editor.registerUpdateListener(notify), () =>
        element?.removeEventListener('toggle', notify)
      );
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

function $setOpen(section: SplitBlockNode, open: boolean) {
  if (section.isOpen() === open) return;
  const selection = $getSelection();
  // A caret in text that closes moves to the title.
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
        $setOpen(section, section.getKey() === key && open);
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
