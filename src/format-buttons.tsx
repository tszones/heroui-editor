import { ToggleButton, Tooltip } from '@heroui/react';
import type { LexicalEditor } from 'lexical';
import {
  Bold,
  Code,
  Italic,
  type LucideIcon,
  Strikethrough,
  Underline,
} from 'lucide-react';
import { toggleInlineFormat } from './block-commands.ts';
import type { InlineFormat } from './blocks.ts';
import { useEditorMessages } from './editor-messages.tsx';
import { ShortcutTip, useShortcut } from './shortcuts.tsx';
import type { SelectionState } from './use-selection-state.ts';

const inlineFormats = [
  { format: 'bold', icon: Bold },
  { format: 'italic', icon: Italic },
  { format: 'underline', icon: Underline },
  { format: 'strikethrough', icon: Strikethrough },
  { format: 'code', icon: Code },
] as const satisfies readonly { format: InlineFormat; icon: LucideIcon }[];

function FormatButton({
  editor,
  isSelected,
  format,
  icon: Icon,
}: (typeof inlineFormats)[number] & {
  editor: LexicalEditor;
  isSelected: boolean;
}) {
  const { formats } = useEditorMessages();
  const { text, render } = useShortcut(format);
  return (
    <Tooltip delay={600}>
      <ToggleButton
        render={render}
        isIconOnly
        size="sm"
        variant="ghost"
        aria-label={formats[format]}
        isSelected={isSelected}
        className="size-8 min-w-8 rounded-md"
        onPress={() => toggleInlineFormat(editor, format)}
      >
        <Icon className="size-4" />
      </ToggleButton>
      <Tooltip.Content>
        <ShortcutTip label={formats[format]} text={text} />
      </Tooltip.Content>
    </Tooltip>
  );
}

export function FormatButtons({
  editor,
  selection,
  include,
}: {
  editor: LexicalEditor;
  selection: SelectionState;
  include?: readonly InlineFormat[];
}) {
  const shown = include
    ? inlineFormats.filter((item) => include.includes(item.format))
    : inlineFormats;
  return shown.map((item) => (
    <FormatButton
      key={item.format}
      {...item}
      editor={editor}
      isSelected={selection[item.format]}
    />
  ));
}
