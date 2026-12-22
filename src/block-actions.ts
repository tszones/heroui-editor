import {
  ArrowDown,
  ArrowUp,
  ImagePlus,
  type LucideIcon,
  Pilcrow,
  Table2,
} from 'lucide-react';

import { blockSpec, menuBlockSpecs } from './block-registry.ts';
import type { EditorMessages } from './editor-messages.tsx';

const insertableBlocks: Record<string, string> = {
  ...Object.fromEntries(menuBlockSpecs.map(({ id, label }) => [id, label])),
  table: 'Table',
  image: 'Image',
};

const extraBlockIcons: Record<string, LucideIcon> = {
  table: Table2,
  image: ImagePlus,
};

export const itemIconClassName = 'size-4 shrink-0 text-muted';

export interface BlockActionItem {
  id: string;
  label: string;
  accessibleLabel: string;
  icon: LucideIcon;
}

export interface BlockActionGroups {
  move: BlockActionItem[];
  insert: BlockActionItem[];
}

/** Pure copy/icon model for the gutter menu, shared with unit tests. */
export function blockActionGroups(
  builtInImage: boolean,
  messages: Pick<EditorMessages, 'blocks' | 'writing'>
): BlockActionGroups {
  const { blocks: blockMessages, writing } = messages;
  const move: BlockActionItem[] = [
    {
      id: 'moveUp',
      label: writing.moveUp,
      accessibleLabel: writing.moveUp,
      icon: ArrowUp,
    },
    {
      id: 'moveDown',
      label: writing.moveDown,
      accessibleLabel: writing.moveDown,
      icon: ArrowDown,
    },
  ];
  const insert = Object.entries(insertableBlocks)
    .filter(([id]) => id !== 'image' || builtInImage)
    .map(([id, fallbackLabel]) => {
      const label =
        id === 'table'
          ? writing.table
          : id === 'image'
            ? writing.image
            : (blockMessages[id] ?? fallbackLabel);
      return {
        id,
        label,
        accessibleLabel: writing.insertBlockBelow.replace('{block}', label),
        icon: blockSpec(id)?.icon ?? extraBlockIcons[id] ?? Pilcrow,
      };
    });
  return { move, insert };
}
