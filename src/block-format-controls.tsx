import { Button, Dropdown } from '@heroui/react';
import type { LexicalEditor } from 'lexical';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  IndentDecrease,
  IndentIncrease,
  type LucideIcon,
} from 'lucide-react';
import { setBlockAlignment } from './block-align.ts';
import {
  type BlockAlignment,
  blockAlignments,
  indentBlock,
  outdentBlock,
} from './block-format.ts';
import { useFirstMessages } from './first-messages.tsx';
import { isFormatAllowed } from './format-access.ts';
import { IconButton } from './icon-button.tsx';
import { mirrored } from './mirrored-icon.tsx';
import { AlignmentList } from './panels-on-demand.tsx';
import { useEditorComposer } from './use-editor-instance.ts';
import { useEditorSelector } from './use-editor-selector.ts';

const iconClassName = 'size-4';

export const alignmentIcons: Record<BlockAlignment, LucideIcon> = {
  start: mirrored(AlignLeft),
  center: AlignCenter,
  end: mirrored(AlignRight),
  justify: AlignJustify,
};

export interface AlignmentOption {
  value: BlockAlignment;
  label: string;
  icon: LucideIcon;
  isActive: boolean;
}

/** Alignment and indent of the selected blocks, for any kind of control. */
export function useAlignment() {
  const editor = useEditorComposer();
  const { alignments } = useFirstMessages();
  const alignment = useEditorSelector((state) => state.selection.alignment);
  const current = alignment ?? 'start';
  return {
    options: blockAlignments.map(
      (value): AlignmentOption => ({
        value,
        label: alignments[value],
        icon: alignmentIcons[value],
        isActive: value === current,
      })
    ),
    icon: alignmentIcons[current],
    apply: (value: BlockAlignment) => setBlockAlignment(editor, value),
    indent: () => indentBlock(editor),
    outdent: () => outdentBlock(editor),
  };
}

/**
 * Alignment is an element property, so the menu reads the active value from the
 * selection state and dispatches a single element-format command.
 */
export function AlignmentMenu({
  editor,
  alignment,
}: {
  editor: LexicalEditor;
  alignment: BlockAlignment | null;
}) {
  const { alignments } = useFirstMessages();
  const ActiveIcon = alignmentIcons[alignment ?? 'start'];
  const activeLabel = alignment ? alignments[alignment] : alignments.start;
  if (!isFormatAllowed(editor, 'alignment')) return null;

  return (
    <Dropdown>
      <Button
        size="sm"
        variant="ghost"
        isIconOnly
        aria-label={activeLabel}
        className="size-8 min-w-8 rounded-md"
      >
        <ActiveIcon className={iconClassName} />
      </Button>
      <Dropdown.Popover data-editor-overlay="">
        <AlignmentList editor={editor} alignment={alignment} />
      </Dropdown.Popover>
    </Dropdown>
  );
}

const OutdentIcon = mirrored(IndentDecrease);
const IndentIcon = mirrored(IndentIncrease);

/** Indent and outdent for the selected blocks. */
export function IndentButtons({
  editor,
  indent,
}: {
  editor: LexicalEditor;
  indent: number;
}) {
  const { commands } = useFirstMessages();
  // Without the format only lists nest.
  const canIndent = useEditorSelector(
    ({ selection }) =>
      isFormatAllowed(editor, 'indent') ||
      ['bullet', 'number', 'check'].includes(selection.block)
  );
  return (
    <>
      <IconButton
        label={commands.outdent}
        icon={OutdentIcon}
        isDisabled={indent === 0}
        onPress={() => outdentBlock(editor)}
      />
      <IconButton
        label={commands.indent}
        icon={IndentIcon}
        isDisabled={!canIndent}
        onPress={() => indentBlock(editor)}
      />
    </>
  );
}
