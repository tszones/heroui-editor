import {
  $createHeadingNode,
  $isHeadingNode,
  type HeadingNode,
} from '@lexical/rich-text';
import {
  $createParagraphNode,
  $getEditor,
  $getNodeByKey,
  $getSelection,
  $isElementNode,
  $isParagraphNode,
  $isRangeSelection,
  $isRootNode,
  type ElementNode,
  HISTORY_PUSH_TAG,
  type LexicalEditor,
  type LexicalNode,
  mergeRegister,
  type NodeKey,
} from 'lexical';
import { isBlockAllowed } from './block-access.ts';
import { $enterNewBlock } from './block-focus-new.ts';
import {
  $dataOf,
  $isDefinedNode,
  definedBlocks,
  definitionOf,
} from './block-node.ts';
import { $createDefinedBlock, nodeClassOf } from './block-node-class.tsx';
import { ownerOf } from './block-owner.ts';
import type { BlockDefinition } from './define-block.ts';

/** An empty block with nothing in it, not even an item. */
function $emptyBlock(definition: BlockDefinition, data?: object): ElementNode {
  const node = nodeClassOf(definition).create({ ...definition.data, ...data });
  if (!$isElementNode(node)) throw new Error('This block holds no blocks');
  return node;
}

/** Nothing written yet: only empty lines. */
export const $isBlank = (frame: ElementNode): boolean =>
  frame.isEmpty() ||
  frame
    .getChildren()
    .every(
      (child) =>
        ($isParagraphNode(child) || $isHeadingNode(child)) && child.isEmpty()
    );

/** The title line of a block that has one. */
export function $titleOf(frame: LexicalNode | null): HeadingNode | null {
  if (!definitionOf(frame)?.title || !$isElementNode(frame)) return null;
  const first = frame.getFirstChild();
  return $isHeadingNode(first) ? first : null;
}

export const $isItem = (
  node: LexicalNode | null | undefined
): node is ElementNode =>
  $isElementNode(node) && ownerOf(definitionOf(node)) !== undefined;

/** Puts a new item next to one and the caret in it. */
export function $addItemAfter(item: ElementNode): void {
  const definition = definitionOf(item);
  if (!definition) return;
  const next = $createDefinedBlock(definition);
  item.insertAfter(next);
  $enterNewBlock($getEditor(), next);
}

/** Adds an item after the one with the caret, or at the end of the block. */
export function addItem(editor: LexicalEditor, key: NodeKey): void {
  if (!editor.isEditable()) return;
  editor.getRootElement()?.focus({ preventScroll: true });
  editor.update(
    () => {
      const node = $getNodeByKey(key);
      if ($isItem(node)) return $addItemAfter(node);
      if (!$isElementNode(node)) return;
      const selection = $getSelection();
      const caret = $isRangeSelection(selection)
        ? selection.focus.getNode()
        : null;
      const current = node
        .getChildren()
        .find((item) => caret && (item.is(caret) || item.isParentOf(caret)));
      const last = current ?? node.getLastChild();
      if ($isItem(last)) $addItemAfter(last);
    },
    { tag: HISTORY_PUSH_TAG }
  );
}

/** What a block brings along when it turns into an item. */
function $contentFor(item: BlockDefinition, from: LexicalNode): LexicalNode[] {
  if (item.content !== 'text')
    return $isElementNode(from) ? from.getChildren() : [from];
  if (!$isElementNode(from)) return from.isInline() ? [from] : [];
  return from
    .getChildren()
    .flatMap((child) =>
      child.isInline() ? [child] : $contentFor(item, child)
    );
}

/** Only items are in a block with items. Whatever else arrives becomes one. */
function $tidyItems(block: ElementNode, item: BlockDefinition): void {
  let open: ElementNode | null = null;
  for (const child of block.getChildren()) {
    if (definitionOf(child) === item) {
      open = null;
      continue;
    }
    const isForeign = $isItem(child);
    if (!open || isForeign) {
      open = $emptyBlock(item);
      child.insertBefore(open);
    }
    if (isForeign || item.content === 'text') {
      open.append(...$contentFor(item, child));
      child.remove();
      open = null;
    } else open.append(child);
  }
  if (!block.isEmpty()) return;
  // Its last item was deleted or dragged away.
  if (
    $isRootNode(block.getParent()) &&
    !block.getPreviousSibling() &&
    !block.getNextSibling()
  )
    block.replace($createParagraphNode());
  else block.remove();
}

/** Items pasted into the text of an item go below it. */
function $liftOut(item: ElementNode, parent: ElementNode): void {
  let last: LexicalNode = parent;
  for (const node of [item, ...item.getNextSiblings()]) {
    if (definitionOf(node) !== definitionOf(item)) continue;
    last.insertAfter(node);
    last = node;
  }
  if ($isBlank(parent)) parent.remove();
}

/** An item outside its block, such as a pasted one, gets that block around it. */
function $placeItem(item: ElementNode, owner: BlockDefinition): void {
  const definition = definitionOf(item);
  const parent = item.getParent();
  if (!parent || definitionOf(parent)?.item) return;
  if (definitionOf(parent) === definition) {
    $liftOut(item, parent);
    return;
  }
  const block = $emptyBlock(owner);
  const run: LexicalNode[] = [];
  for (const node of [item, ...item.getNextSiblings()]) {
    if (definitionOf(node) !== definition) break;
    run.push(node);
  }
  item.insertBefore(block);
  block.append(...run);
}

/** The first line of a block with a title is a heading. */
function $keepTitle(frame: ElementNode): void {
  const first = frame.getFirstChild();
  if ($isHeadingNode(first)) return;
  const editor = $getEditor();
  // A host may leave headings out. The first line is then a plain one.
  if (![1, 2, 3, 4, 5, 6].some((level) => isBlockAllowed(editor, `h${level}`)))
    return;
  const title = $createHeadingNode('h3');
  if ($isParagraphNode(first)) first.replace(title, true);
  else if (first) first.insertBefore(title);
  else frame.append(title);
}

/** Keeps titles and items in shape, whatever is typed, pasted or dropped. */
export function registerItems(editor: LexicalEditor): () => void {
  return mergeRegister(
    ...definedBlocks(editor).flatMap((definition) => {
      const { item, title } = definition;
      const owner = ownerOf(definition);
      if (!item && !title && !owner) return [];
      return editor.registerNodeTransform(nodeClassOf(definition), (node) => {
        if (!$isElementNode(node) || !node.isAttached()) return;
        if (item) $tidyItems(node, item);
        if (title) $keepTitle(node);
        if (owner) $placeItem(node, owner);
      });
    })
  );
}

/** Splits the block with items at an empty one and goes on writing there. */
export function $leaveItems(item: ElementNode): void {
  const block = item.getParent();
  if (!block) return;
  const line = $createParagraphNode();
  const rest = item.getNextSiblings();
  block.insertAfter(line);
  const definition = definitionOf(block);
  if (rest.length > 0 && definition && $isDefinedNode(block)) {
    const tail = $emptyBlock(definition, $dataOf(block));
    line.insertAfter(tail);
    tail.append(...rest);
  }
  item.remove();
  line.select();
}
