import type { RootNode } from 'lexical';
import type { BlockDefinition } from './define-block.ts';

/** Which block an item belongs to. Known as soon as both are described. */
const owners = new WeakMap<BlockDefinition, BlockDefinition>();

export function rememberOwner(item: BlockDefinition, owner: object): void {
  if (!owners.has(item)) owners.set(item, owner as BlockDefinition);
}

/** The block with `items` that an item belongs to. */
export const ownerOf = (
  definition: BlockDefinition | null | undefined
): BlockDefinition | undefined =>
  definition ? owners.get(definition) : undefined;

/** Holds blocks, and not just a line of text. */
export const holdsBlocks = (
  definition: BlockDefinition | null | undefined
): boolean =>
  definition?.content === 'blocks' || definition?.content === 'items';

/** Every block once, with the items that come along. */
export const withItems = (
  definitions: readonly BlockDefinition[]
): BlockDefinition[] => [
  ...new Set(
    definitions.flatMap((entry) => (entry.item ? [entry, entry.item] : [entry]))
  ),
];

export interface ItemPlace {
  index: number;
  count: number;
  parentData: Readonly<Record<string, unknown>>;
  itemsData: readonly Readonly<Record<string, unknown>>[];
  /** The document around it, while the editor writes HTML. */
  root?: RootNode;
}

export const noPlace: ItemPlace = {
  index: 0,
  count: 0,
  parentData: {},
  itemsData: [],
};
