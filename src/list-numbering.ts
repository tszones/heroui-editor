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
  createCommand,
  createState,
  type DOMConversion,
  type DOMExportOutputMap,
  type ElementNode,
  HISTORY_PUSH_TAG,
  type LexicalEditor,
  type LexicalNode,
  type NodeKey,
  RootNode,
} from 'lexical';
import { CalloutNode } from './callout-node.ts';
import {
  isListNumbering,
  type ListNumbering,
  listNumberings,
  numberingAttributes,
} from './list-number-style.ts';
import { SplitLaneNode } from './split-block.ts';

export type { ListNumbering } from './list-number-style.ts';

const numberingState = createState('numbering', {
  parse: (value): ListNumbering => (isListNumbering(value) ? value : '1'),
});
const continuedState = createState('continued', {
  parse: (value) => value === true,
});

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

const $isNumbered = (node: LexicalNode | null): node is ListNode =>
  $isListNode(node) && node.getListType() === 'number';

/** An item that only holds a nested list has no number of its own. */
const $hasNumber = (item: LexicalNode): item is ListItemNode =>
  $isListItemNode(item) && !$isListNode(item.getFirstChild());

function $listBefore(list: ListNode): ListNode | null {
  let node = list.getPreviousSibling();
  while (node && !$isNumbered(node)) node = node.getPreviousSibling();
  return node;
}

/** The numbered list around a node, innermost first. */
export function $numberedListOf(node: LexicalNode | null): ListNode | null {
  let current = node;
  while (current && !$isListNode(current)) current = current.getParent();
  return $isNumbered(current) ? current : null;
}

export function $getListNumbering(list: ListNode): ListNumberingInfo {
  return {
    style: $getState(list, numberingState),
    start: list.getStart(),
    continued: $getState(list, continuedState),
    canContinue: $listBefore(list) !== null,
  };
}

export function $setListNumbering(
  list: ListNode,
  { style, start, continued }: ListNumberingChange
): void {
  if (!$isNumbered(list)) return;
  if (style) $setState(list, numberingState, style);
  if (start !== undefined) {
    $setState(list, continuedState, false);
    list.setStart(Math.max(0, Math.trunc(start)));
  }
  if (continued === undefined) return;
  const before = $listBefore(list);
  if (continued && !before) return;
  $setState(list, continuedState, continued);
  if (continued && before)
    $setState(list, numberingState, $getState(before, numberingState));
  if (!continued && start === undefined) list.setStart(1);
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

/** Keeps every continued list next to the one it follows. */
function $followNumbers(parent: ElementNode): void {
  let next = 1;
  for (const child of parent.getChildren()) {
    if (!$isNumbered(child)) continue;
    if ($getState(child, continuedState) && child.getStart() !== next)
      child.setStart(next);
    next = child.getStart() + child.getChildren().filter($hasNumber).length;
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

function numberingFromCss(value = ''): ListNumbering | undefined {
  const name = value.replace('latin', 'alpha');
  return Object.keys(listNumberings)
    .filter(isListNumbering)
    .find((style) => listNumberings[style] === name);
}

/** Google Docs and Word write the style on the items instead of the list. */
function numberingOf(element: HTMLElement): ListNumbering | undefined {
  const type = element.getAttribute('type');
  const item = element.querySelector<HTMLElement>(':scope > li');
  if (isListNumbering(type)) return type;
  return (
    numberingFromCss(element.style.listStyleType) ??
    numberingFromCss(item?.style.listStyleType)
  );
}

/** Adds the numbering of an `<ol>` to the conversion that makes the list. */
export function withNumbering(
  element: HTMLElement,
  base: DOMConversion
): DOMConversion {
  const style = numberingOf(element);
  const continued = element.hasAttribute('data-continued');
  if (!continued && (!style || style === '1')) return base;
  return {
    ...base,
    conversion: (dom) => {
      const output = base.conversion(dom);
      const list = output?.node;
      if (list && !Array.isArray(list) && $isListNode(list)) {
        if (style) $setState(list, numberingState, style);
        if (continued) $setState(list, continuedState, true);
      }
      return output;
    },
  };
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
