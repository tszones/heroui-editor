import type { LexicalEditor } from 'lexical';
import type { NodeBlockDefinition } from './define-node-block.ts';

const known = new WeakMap<LexicalEditor, readonly NodeBlockDefinition[]>();
const none: readonly NodeBlockDefinition[] = [];

/** Blocks made with `defineNodeBlock` that this editor got in `extensions`. */
export const nodeBlocks = (
  editor: LexicalEditor
): readonly NodeBlockDefinition[] => known.get(editor) ?? none;

export const setNodeBlocks = (
  editor: LexicalEditor,
  blocks: readonly NodeBlockDefinition[]
): void => {
  known.set(editor, blocks);
};
