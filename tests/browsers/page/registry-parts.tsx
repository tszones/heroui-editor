import type { BlockDefinition } from 'heroui-editor/extend';
import type { ComponentType, ReactElement } from 'react';

const panels = import.meta.glob<Record<string, ComponentType>>([
  '../../../site/registry/*.tsx',
  '!**/block-*.tsx',
]);
const blocks = import.meta.glob<Record<string, BlockDefinition>>(
  '../../../site/registry/block-*.tsx'
);

/** The component a panel file is named after: `find-bar` has `FindBar`. */
export async function loadPanel(id: string): Promise<ReactElement> {
  const file = await panels[`../../../site/registry/${id}.tsx`]();
  const name = id.replaceAll('-', '');
  const Panel = Object.entries(file).find(
    ([key]) => key.toLowerCase() === name
  )?.[1];
  if (!Panel) throw new Error(`No component in ${id}.tsx`);
  return <Panel key={id} />;
}

/** The block a file is named after: `block-steps` has `steps`. */
export async function loadBlock(name: string): Promise<BlockDefinition> {
  const file = await blocks[`../../../site/registry/block-${name}.tsx`]();
  return file[name];
}
