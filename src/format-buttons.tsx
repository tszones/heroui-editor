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
import { IconButton } from './icon-button.tsx';
import type { SelectionState } from './use-selection-state.ts';

const inlineFormats = [
  { format: 'bold', icon: Bold },
  { format: 'italic', icon: Italic },
  { format: 'underline', icon: Underline },
  { format: 'strikethrough', icon: Strikethrough },
  { format: 'code', icon: Code },
] as const satisfies readonly { format: InlineFormat; icon: LucideIcon }[];

export function FormatButtons({
  editor,
  selection,
  include,
}: {
  editor: LexicalEditor;
  selection: SelectionState;
  include?: readonly InlineFormat[];
}) {
  const { formats } = useEditorMessages();
  const shown = include
    ? inlineFormats.filter((item) => include.includes(item.format))
    : inlineFormats;
  return shown.map(({ format, icon }) => (
    <IconButton
      key={format}
      label={formats[format]}
      icon={icon}
      shortcut={format}
      isSelected={selection[format]}
      onPress={() => toggleInlineFormat(editor, format)}
    />
  ));
}
