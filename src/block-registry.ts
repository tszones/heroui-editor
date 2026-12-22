import { $createCodeNode, $isCodeNode } from '@lexical/code';
import { Code } from 'lucide-react';
import type { BlockSpec } from './block-spec.ts';
import { extendedBlocks, pullQuote, textBlocks } from './built-in/index.ts';
import { $mergeIntoCodeBlock } from './code-block-convert.ts';
import { $isCodeGroupNode } from './code-group-node.ts';
import { specOfNodeBlock } from './node-block-spec.ts';

const codeSpec: BlockSpec = {
  id: 'code',
  label: 'Code block',
  hint: '```',
  icon: Code,
  surface: 'inline',
  create: () => $createCodeNode(),
  transform: $mergeIntoCodeBlock,
  matches: (node) => $isCodeNode(node) || $isCodeGroupNode(node),
};

/**
 * Every block the menus know about. Order is the order the block selector
 * shows, so text blocks stay above the insert-only ones.
 */
export const blockSpecs: BlockSpec[] = [
  ...[...textBlocks, pullQuote].map(specOfNodeBlock),
  codeSpec,
  ...extendedBlocks
    .filter((block) => block.create && block !== pullQuote)
    .map(specOfNodeBlock),
];

export const blockSpecsById = new Map(
  blockSpecs.map((spec) => [spec.id, spec])
);

/** Blocks offered by the slash menu, the block menu and the block selector. */
export const menuBlockSpecs = blockSpecs.filter((spec) => !spec.offMenu);

/** Specs that can replace a text block; insert-only blocks have no transform. */
export const textBlockSpecs = menuBlockSpecs.filter(
  (spec) => spec.transform !== undefined || spec.command !== undefined
);

export function blockSpec(id: string): BlockSpec | undefined {
  return blockSpecsById.get(id);
}
