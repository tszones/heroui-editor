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
import { useApplePlatform } from './platform.ts';
import { formatShortcutText } from './shortcut-text.ts';
import type { SelectionState } from './use-selection-state.ts';

const inlineFormats: Array<{
  format: InlineFormat;
  icon: LucideIcon;
}> = [
  { format: 'bold', icon: Bold },
  { format: 'italic', icon: Italic },
  { format: 'underline', icon: Underline },
  { format: 'strikethrough', icon: Strikethrough },
  { format: 'code', icon: Code },
];

export function FormatButtons({
  editor,
  selection,
  include,
}: {
  editor: LexicalEditor;
  selection: SelectionState;
  include?: readonly InlineFormat[];
}) {
  const { formats, keys } = useEditorMessages();
  const apple = useApplePlatform();
  const shown = include
    ? inlineFormats.filter((item) => include.includes(item.format))
    : inlineFormats;

  return (
    <>
      {shown.map(({ format, icon: Icon }) => (
        <Tooltip key={format} delay={600}>
          <ToggleButton
            isIconOnly
            size="sm"
            variant="ghost"
            aria-label={formats[format]}
            isSelected={selection[format]}
            className="size-8 min-w-8 rounded-md"
            onPress={() => toggleInlineFormat(editor, format)}
          >
            <Icon className="size-4" />
          </ToggleButton>
          <Tooltip.Content>
            {formats[format]}{' '}
            <kbd dir="ltr" className="font-sans text-muted">
              {formatShortcutText(format, apple, keys)}
            </kbd>
          </Tooltip.Content>
        </Tooltip>
      ))}
    </>
  );
}
