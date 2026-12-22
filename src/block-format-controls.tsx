import { Button, Dropdown, Tooltip } from '@heroui/react';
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

import {
  type BlockAlignment,
  blockAlignments,
  indentBlock,
  outdentBlock,
  setBlockAlignment,
} from './block-format.ts';
import { useEditorMessages } from './editor-messages.tsx';
import { mirrored } from './mirrored-icon.tsx';
import { AlignmentList } from './panels-on-demand.tsx';
import { useEditorComposer, useEditorSelector } from './use-editor-selector.ts';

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
  const { alignments } = useEditorMessages();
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

/** Alignment menu for the selection, usable in any toolbar. */
export function EditorAlignmentMenu() {
  const editor = useEditorComposer();
  const alignment = useEditorSelector((state) => state.selection.alignment);
  return <AlignmentMenu editor={editor} alignment={alignment} />;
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
  const { alignments } = useEditorMessages();
  const ActiveIcon = alignmentIcons[alignment ?? 'start'];
  const activeLabel = alignment ? alignments[alignment] : alignments.start;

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

/** Indent and outdent for the selected blocks. */
export function IndentButtons({
  editor,
  indent,
}: {
  editor: LexicalEditor;
  indent: number;
}) {
  const { commands } = useEditorMessages();
  return (
    <>
      <Tooltip delay={600}>
        <Button
          isIconOnly
          size="sm"
          variant="ghost"
          aria-label={commands.outdent}
          isDisabled={indent === 0}
          className="size-8 min-w-8 rounded-md"
          onPress={() => outdentBlock(editor)}
        >
          <IndentDecrease className={`${iconClassName} rtl:-scale-x-100`} />
        </Button>
        <Tooltip.Content>{commands.outdent}</Tooltip.Content>
      </Tooltip>
      <Tooltip delay={600}>
        <Button
          isIconOnly
          size="sm"
          variant="ghost"
          aria-label={commands.indent}
          className="size-8 min-w-8 rounded-md"
          onPress={() => indentBlock(editor)}
        >
          <IndentIncrease className={`${iconClassName} rtl:-scale-x-100`} />
        </Button>
        <Tooltip.Content>{commands.indent}</Tooltip.Content>
      </Tooltip>
    </>
  );
}
