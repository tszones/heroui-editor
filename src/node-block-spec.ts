import type { BlockSpec } from './block-spec.ts';
import { isNodeBlock, type NodeBlockDefinition } from './define-node-block.ts';
import { everyText } from './localized-text.ts';

const surfaces: Record<string, BlockSpec['surface']> = {
  text: 'inline',
  insert: 'custom',
  layout: 'regions',
};
const specs = new WeakMap<NodeBlockDefinition, BlockSpec>();

/** What the menus, the block handle and the announcements know of a block. */
export function specOfNodeBlock(block: NodeBlockDefinition): BlockSpec {
  const current = specs.get(block);
  if (current) return current;
  const { type, label, hint, icon, create, convert, command } = block;
  if (!create)
    throw new Error(`"${type}" asks for its content first, so it has no spec.`);
  const isText = convert !== undefined || command !== undefined;
  const spec: BlockSpec = {
    id: type,
    label: everyText(label)[0],
    icon,
    surface: isText ? 'inline' : surfaces[block.group ?? 'insert'],
    create,
    matches: (node) => isNodeBlock(block, node),
    ...(hint !== undefined && { hint }),
    ...(convert && { transform: convert }),
    ...(command && { command }),
    ...(block.isHidden !== undefined && { offMenu: block.isHidden }),
  };
  specs.set(block, spec);
  return spec;
}
