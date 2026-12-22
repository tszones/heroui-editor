import type { LexicalEditor, LexicalNode } from 'lexical';
import { definedBlocks, definitionOf } from './block-node.ts';
import { $createDefinedBlock } from './block-node-class.tsx';
import { holdsBlocks, ownerOf } from './block-owner.ts';
import type { BlockSpec } from './block-spec.ts';
import type { BlockDefinition, BlockGroup } from './define-block.ts';
import type { NodeBlockDefinition } from './define-node-block.ts';
import { everyText } from './localized-text.ts';
import { specOfNodeBlock } from './node-block-spec.ts';
import { nodeBlocks } from './node-blocks.ts';

/** Icon and names of a block from `extensions`, for the menus. */
export interface DefinedSpec extends BlockSpec {
  group: BlockGroup;
  /** The label in every language and the keywords, for searching. */
  terms: string[];
}

const specs = new WeakMap<BlockDefinition, DefinedSpec>();

function specOf(definition: BlockDefinition): DefinedSpec {
  const current = specs.get(definition);
  if (current) return current;
  const { type, label, hint, icon, keywords } = definition;
  const terms = everyText(label);
  const spec: DefinedSpec = {
    id: type,
    label: terms[0],
    hint,
    icon,
    surface: holdsBlocks(definition) ? 'regions' : 'custom',
    offMenu: definition.isHidden || ownerOf(definition) !== undefined,
    create: () => $createDefinedBlock(definition),
    matches: (node: LexicalNode) => definitionOf(node) === definition,
    group: definition.group ?? 'insert',
    terms: [...terms, ...(keywords ?? [])],
  };
  specs.set(definition, spec);
  return spec;
}

const ofNode = (block: NodeBlockDefinition): DefinedSpec => ({
  ...specOfNodeBlock(block),
  group: block.group ?? 'insert',
  terms: [...everyText(block.label), ...(block.keywords ?? [])],
});

/** Blocks this editor got through `extensions`. */
export const definedSpecs = (editor: LexicalEditor): DefinedSpec[] => [
  ...definedBlocks(editor).map(specOf),
  ...nodeBlocks(editor)
    .filter(({ create }) => create)
    .map(ofNode),
];

export const definedSpec = (
  editor: LexicalEditor,
  id: string
): DefinedSpec | undefined =>
  definedSpecs(editor).find((spec) => spec.id === id);
