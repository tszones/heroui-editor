import { Button, Dropdown, Label, Tooltip } from '@heroui/react';
import type { LexicalEditor } from 'lexical';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Check,
  IndentDecrease,
  IndentIncrease,
  type LucideIcon,
  RemoveFormatting,
} from 'lucide-react';

import {
  type BlockAlignment,
  blockAlignments,
  indentBlock,
  outdentBlock,
  setBlockAlignment,
} from './block-format.ts';
import { useEditorMessages } from './editor-messages.tsx';

const iconClassName = 'size-4';

const alignmentIcons: Record<BlockAlignment, LucideIcon> = {
  start: AlignLeft,
  center: AlignCenter,
  end: AlignRight,
  justify: AlignJustify,
};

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
  const { alignments, commands } = useEditorMessages();
  const ActiveIcon = alignment ? alignmentIcons[alignment] : AlignLeft;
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
      <Dropdown.Popover>
        <Dropdown.Menu
          aria-label={commands.alignment}
          onAction={(key) => {
            const value = key === 'reset' ? null : (key as BlockAlignment);
            setBlockAlignment(editor, value);
          }}
        >
          {blockAlignments.map((value) => {
            const Icon = alignmentIcons[value];
            const isActive = alignment === value;
            return (
              <Dropdown.Item
                key={value}
                id={value}
                textValue={alignments[value]}
                className="rounded-md"
              >
                <Icon className="size-4 text-muted" />
                <Label>{alignments[value]}</Label>
                {isActive ? (
                  <Check className="ms-auto size-3.5 text-accent" />
                ) : null}
              </Dropdown.Item>
            );
          })}
          <Dropdown.Item
            key="reset"
            id="reset"
            textValue={commands.defaultAlignment}
            className="rounded-md"
          >
            <RemoveFormatting className="size-4 text-muted" />
            <Label>{commands.defaultAlignment}</Label>
            {alignment === null ? (
              <Check className="ms-auto size-3.5 text-accent" />
            ) : null}
          </Dropdown.Item>
        </Dropdown.Menu>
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
          <IndentDecrease className={iconClassName} />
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
          <IndentIncrease className={iconClassName} />
        </Button>
        <Tooltip.Content>{commands.indent}</Tooltip.Content>
      </Tooltip>
    </>
  );
}
