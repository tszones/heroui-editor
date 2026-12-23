import {
  $getNodeByKey,
  $isDecoratorNode,
  $isElementNode,
  type DecoratorNode,
  type ElementNode,
  HISTORY_MERGE_TAG,
  HISTORY_PUSH_TAG,
  type Klass,
  type LexicalEditor,
  type LexicalNode,
  type NodeKey,
  SKIP_DOM_SELECTION_TAG,
} from 'lexical';
import { holdsBlocks } from './block-owner.ts';
import type { BlockDefinition } from './define-block.ts';
import { CONTINUED_EDIT_TAG } from './editor-history.ts';

/** A node made from `defineBlock`. */
export type DefinedNode = (ElementNode | DecoratorNode<unknown>) & {
  __data: object;
};

const definitions = new WeakMap<object, BlockDefinition>();

export function rememberDefinition(
  klass: Klass<LexicalNode>,
  definition: BlockDefinition
): void {
  definitions.set(klass, definition);
}

/** The definition behind a node, or null for the editor's own nodes. */
export const definitionOf = (
  node: LexicalNode | null | undefined
): BlockDefinition | null =>
  (node && definitions.get(node.constructor)) ?? null;

export const $isDefinedNode = (
  node: LexicalNode | null | undefined
): node is DefinedNode => definitionOf(node) !== null;

/** Holds paragraphs, lists and other blocks, or items. */
export const $isDefinedContainer = (
  node: LexicalNode | null | undefined
): node is ElementNode & DefinedNode =>
  $isElementNode(node) && holdsBlocks(definitionOf(node));

export const $dataOf = (node: DefinedNode): object => node.getLatest().__data;

const known = new WeakMap<LexicalEditor, readonly BlockDefinition[]>();

/** Blocks from `extensions`, in the order they were passed. */
export function definedBlocks(
  editor: LexicalEditor
): readonly BlockDefinition[] {
  const current = known.get(editor);
  if (current) return current;
  const found = Array.from(editor._nodes.values(), ({ klass }) =>
    definitions.get(klass)
  ).filter((definition) => definition !== undefined);
  known.set(editor, found);
  return found;
}

/** Typing in a field of the block is one undo step until the writer pauses. */
const pause = 800;
const nothing = { key: '', fields: '', at: 0 };
let last = nothing;

export function endTyping(): void {
  last = nothing;
}

export function updateBlockData(
  editor: LexicalEditor,
  key: NodeKey,
  patch: object
): void {
  if (!editor.isEditable()) return;
  const fields = Object.keys(patch).sort().join();
  const now = Date.now();
  const continues =
    last.key === key && last.fields === fields && now - last.at < pause;
  editor.update(
    () => {
      const node = $getNodeByKey(key);
      if (!$isDefinedNode(node)) return;
      const data = $dataOf(node);
      const changed = Object.entries(patch).some(
        ([name, value]) => Reflect.get(data, name) !== value
      );
      if (!changed) return;
      node.getWritable().__data = { ...data, ...patch };
      last = { key, fields, at: now };
    },
    {
      tag: [
        ...(continues
          ? [HISTORY_MERGE_TAG, CONTINUED_EDIT_TAG]
          : [HISTORY_PUSH_TAG]),
        // The caret stays in the field of the block.
        SKIP_DOM_SELECTION_TAG,
      ],
    }
  );
}

export function removeBlock(editor: LexicalEditor, key: NodeKey): void {
  if (!editor.isEditable()) return;
  editor.update(
    () => {
      const node = $getNodeByKey(key);
      if (!$isElementNode(node) && !$isDecoratorNode(node)) return;
      node.selectNext();
      node.remove();
    },
    { tag: HISTORY_PUSH_TAG }
  );
}
