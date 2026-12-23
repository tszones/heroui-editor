import { useLocale } from '@heroui/react';
import type { LucideIcon } from 'lucide-react';
import { useContext, useMemo } from 'react';
import { blockSpec, blockSpecs, textBlockSpecs } from './block-registry.ts';
import { blockShortcutLabel } from './block-shortcut-label.ts';
import type { BlockSpec } from './block-spec.ts';
import { supportsBlock } from './block-support.ts';
import type { BlockType } from './blocks.ts';
import { useFirstMessages } from './first-messages.tsx';
import { HeadingLevels, offersBlock } from './heading-levels.ts';
import { useApplePlatform } from './platform.ts';
import { useEditorComposer } from './use-editor-instance.ts';
import { useEditorSelector } from './use-editor-selector.ts';
import { whileWriting } from './writing-on-demand.tsx';

export type BlockTypeGroup = 'heading' | 'list' | 'text';

export interface BlockTypeOption {
  id: BlockType;
  label: string;
  /** English name, so a search field finds it in every language. */
  name: string;
  /** Markdown marker, for example `##`. */
  hint?: string;
  icon: LucideIcon;
  shortcut?: string;
  group: BlockTypeGroup;
  /** Every selected block already has this type. */
  isActive: boolean;
}

export interface BlockTypes {
  options: BlockTypeOption[];
  /** Type of the first selected block. */
  current: BlockTypeOption;
  /** The selection covers blocks of different types. */
  isMixed: boolean;
  /** Label for a trigger: the current type, or "Mixed". */
  label: string;
  isDisabled: boolean;
  /** Converts every selected block; the selection stays. */
  apply: (type: BlockType) => void;
}

const groups: Record<string, BlockTypeGroup> = {
  h1: 'heading',
  h2: 'heading',
  h3: 'heading',
  h4: 'heading',
  h5: 'heading',
  h6: 'heading',
  bullet: 'list',
  number: 'list',
  check: 'list',
};

/**
 * Read and change the block type of the selection, for any kind of menu.
 * Without `include` it offers every text block and the editor's heading levels.
 */
export function useBlockTypes(include?: readonly BlockType[]): BlockTypes {
  const editor = useEditorComposer();
  const { blocks, commands, keys } = useFirstMessages();
  const { locale } = useLocale();
  const levels = useContext(HeadingLevels);
  const apple = useApplePlatform();
  const block = useEditorSelector((state) => state.selection.block);
  const isMixed = useEditorSelector((state) => state.selection.blockMixed);
  const locked = useEditorSelector(
    (state) => !state.editable || state.selection.kind === 'cells'
  );
  return useMemo(() => {
    const toOption = (spec: BlockSpec): BlockTypeOption => ({
      id: spec.id,
      label: blocks[spec.id] ?? spec.label,
      name: spec.label,
      hint: spec.hint,
      icon: spec.icon,
      shortcut: blockShortcutLabel(spec.id, apple, keys, locale),
      group: groups[spec.id] ?? 'text',
      isActive: !isMixed && spec.id === block,
    });
    const spec = blockSpec(block) ?? blockSpecs[0];
    const current = toOption(spec);
    const offered =
      include ??
      textBlockSpecs.flatMap(({ id }) => (offersBlock(id, levels) ? [id] : []));
    return {
      options: offered.flatMap((id) => {
        const entry = blockSpec(id);
        return entry && supportsBlock(editor, id) ? [toOption(entry)] : [];
      }),
      current,
      isMixed,
      label: isMixed ? commands.mixedBlocks : current.label,
      isDisabled: locked || spec.surface === 'regions',
      apply: (type: BlockType) =>
        whileWriting(editor, ({ setBlockType }) => setBlockType(editor, type)),
    };
  }, [
    apple,
    block,
    blocks,
    commands,
    editor,
    include,
    isMixed,
    keys,
    levels,
    locale,
    locked,
  ]);
}
