import {
  $isListItemNode,
  $isListNode,
  type ListItemNode,
  ListNode,
} from '@lexical/list';
import { TableCellNode } from '@lexical/table';
import { mergeRegister } from '@lexical/utils';
import {
  $getNodeByKey,
  $getState,
  $setState,
  createState,
  type DOMExportOutputMap,
  type ElementNode,
  type LexicalEditor,
  type LexicalNode,
  RootNode,
} from 'lexical';
import { CalloutNode } from './callout-node.ts';
import {
  isListNumbering,
  type ListNumbering,
  numberingAttributes,
} from './list-number-style.ts';
import { SplitLaneNode } from './split-block.ts';

export type { ListNumbering } from './list-number-style.ts';

export const numberingState = createState('numbering', {
  parse: (value): ListNumbering => (isListNumbering(value) ? value : '1'),
});
export const continuedState = createState('continued', {
  parse: (value) => value === true,
});

export const $isNumbered = (node: LexicalNode | null): node is ListNode =>
  $isListNode(node) && node.getListType() === 'number';

/** An item that only holds a nested list has no number of its own. */
const $hasNumber = (item: LexicalNode): item is ListItemNode =>
  $isListItemNode(item) && !$isListNode(item.getFirstChild());

const $nextNumber = (list: ListNode): number =>
  list.getStart() + list.getChildren().filter($hasNumber).length;

export function $listBefore(list: ListNode): ListNode | null {
  let node = list.getPreviousSibling();
  while (node && !$isNumbered(node)) node = node.getPreviousSibling();
  return node;
}

/** The numbered list before this one, and the number that comes after it. */
export function $numberAfter(
  list: ListNode
): { list: ListNode; number: number } | null {
  const before = $listBefore(list);
  return before && { list: before, number: $nextNumber(before) };
}

/** Every list around this one, and itself, from the inside out. */
const $listsAround = (list: ListNode): ListNode[] =>
  [list, ...list.getParents()].filter($isListNode);

/** The list that gives each of its levels another number, this one included. */
export const $leveledList = (list: ListNode): ListNode | undefined =>
  $listsAround(list).find(
    (around) => $getState(around, numberingState) === 'levels'
  );

export function $setStyle(list: ListNode, style: ListNumbering): void {
  const leveled = $leveledList(list);
  if (leveled) $setState(leveled, numberingState, '1');
  if (style !== 'levels') {
    $setState(list, numberingState, style);
    return;
  }
  const outer = $listsAround(list).filter($isNumbered).at(-1) ?? list;
  const $clear = (node: LexicalNode) => {
    if ($isNumbered(node)) $setState(node, numberingState, '1');
    if ($isListNode(node) || $isListItemNode(node))
      node.getChildren().forEach($clear);
  };
  $clear(outer);
  $setState(outer, numberingState, style);
}

/** Keeps every continued list next to the one it follows. */
function $followNumbers(parent: ElementNode): void {
  let next = 1;
  for (const child of parent.getChildren()) {
    if (!$isNumbered(child)) continue;
    if ($getState(child, continuedState) && child.getStart() !== next)
      child.setStart(next);
    next = $nextNumber(child);
  }
}

function showStyle(element: Element, style: ListNumbering): void {
  const attributes = numberingAttributes(style);
  for (const name of ['type', 'data-numbering'] as const) {
    const value = attributes[name];
    if (value) element.setAttribute(name, value);
    else element.removeAttribute(name);
  }
}

export function registerListNumbering(editor: LexicalEditor): () => void {
  return mergeRegister(
    editor.registerNodeTransform(ListNode, (list) => {
      const parent = list.getParent();
      if (parent && $isNumbered(list)) $followNumbers(parent);
    }),
    // A list that is removed or moved only marks its old parent.
    editor.registerNodeTransform(RootNode, $followNumbers),
    ...[SplitLaneNode, CalloutNode, TableCellNode]
      .filter((klass) => editor.hasNodes([klass]))
      .map((klass) => editor.registerNodeTransform(klass, $followNumbers)),
    editor.registerMutationListener(ListNode, (changes) => {
      editor.getEditorState().read(() => {
        for (const [key, change] of changes) {
          const list = change === 'destroyed' ? null : $getNodeByKey(key);
          const element = editor.getElementByKey(key);
          if (element && $isListNode(list))
            showStyle(element, $getState(list, numberingState));
        }
      });
    })
  );
}

/** Reading it back is in `blockLookConversions`: one rule per tag. */
export const listNumberingExport: DOMExportOutputMap = new Map([
  [
    ListNode,
    (editor, node) => {
      const output = node.exportDOM(editor);
      const { element } = output;
      if ($isNumbered(node) && element instanceof HTMLElement) {
        showStyle(element, $getState(node, numberingState));
        if ($getState(node, continuedState))
          element.setAttribute('data-continued', '');
      }
      return output;
    },
  ],
]);
