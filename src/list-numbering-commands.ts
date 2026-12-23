import { $isListNode, type ListNode } from '@lexical/list';
import {
  $getNodeByKey,
  $getState,
  createCommand,
  HISTORY_PUSH_TAG,
  type LexicalEditor,
  type LexicalNode,
  type NodeKey,
} from 'lexical';
import type { ListNumbering } from './list-number-style.ts';
import {
  $isNumbered,
  $leveledList,
  $listBefore,
  continuedState,
  numberingState,
} from './list-numbering.ts';
import { $setListNumbering } from './list-numbering-set.ts';

export interface ListNumberingInfo {
  style: ListNumbering;
  start: number;
  /** The list goes on counting where the numbered list before it ends. */
  continued: boolean;
  /** There is a numbered list before this one to continue. */
  canContinue: boolean;
}

export type ListNumberingChange = Partial<
  Pick<ListNumberingInfo, 'style' | 'start' | 'continued'>
>;

export const OPEN_LIST_NUMBERING_COMMAND = createCommand<NodeKey>(
  'OPEN_LIST_NUMBERING_COMMAND'
);

/**
 * Opens the numbering settings for a list. Returns `false` when the editor
 * doesn't show them, for example while it is read-only.
 */
export function openListNumbering(editor: LexicalEditor, key: NodeKey) {
  return editor.dispatchCommand(OPEN_LIST_NUMBERING_COMMAND, key);
}

/** The numbered list around a node, innermost first. */
export function $numberedListOf(node: LexicalNode | null): ListNode | null {
  let current = node;
  while (current && !$isListNode(current)) current = current.getParent();
  return $isNumbered(current) ? current : null;
}

export function $getListNumbering(list: ListNode): ListNumberingInfo {
  return {
    style: $leveledList(list) ? 'levels' : $getState(list, numberingState),
    start: list.getStart(),
    continued: $getState(list, continuedState),
    canContinue: $listBefore(list) !== null,
  };
}

export function setListNumbering(
  editor: LexicalEditor,
  key: NodeKey,
  change: ListNumberingChange
): void {
  editor.update(
    () => {
      const list = $getNodeByKey(key);
      if ($isListNode(list)) $setListNumbering(list, change);
    },
    { tag: HISTORY_PUSH_TAG }
  );
}
