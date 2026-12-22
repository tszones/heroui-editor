import type { Klass, LexicalNode } from 'lexical';
import type { NodeBlockDefinition } from '../define-node-block.ts';
import { poll, review, ruby } from './annotations.ts';
import { callout } from './callout.ts';
import { divider } from './divider.ts';
import { embed, equation, files } from './media.ts';
import { pullQuote } from './pull-quote.ts';
import { regions } from './regions.ts';
import {
  bulletedList,
  checklist,
  headings,
  numberedList,
  paragraph,
  quote,
} from './text.ts';

/**
 * Blocks of `extendedNodes`. Saved HTML is matched in this order, so new ones
 * go last.
 */
export const extendedBlocks: readonly NodeBlockDefinition[] = [
  callout,
  embed,
  ...files,
  equation,
  pullQuote,
  ...regions,
  ruby,
  poll,
  review,
];

/** In every editor. Tables, images and code blocks have files of their own. */
export const textBlocks: readonly NodeBlockDefinition[] = [
  paragraph,
  ...headings,
  bulletedList,
  numberedList,
  checklist,
  quote,
];

/** Every node class once, in the order of the blocks. */
export const nodesOf = (
  blocks: readonly NodeBlockDefinition[]
): Klass<LexicalNode>[] => [...new Set(blocks.flatMap(({ nodes }) => nodes))];

/** Every rule or cleanup once, for blocks that share them. */
export const unique = <Item>(items: readonly Item[]): Item[] => [
  ...new Set(items),
];

export {
  bulletedList,
  callout,
  checklist,
  divider,
  embed,
  equation,
  headings,
  numberedList,
  paragraph,
  pullQuote,
  quote,
  regions,
};
