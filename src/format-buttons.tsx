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
import { useFirstMessages } from './first-messages.tsx';
import { isFormatAllowed } from './format-access.ts';
import { IconButton } from './icon-button.tsx';
import type { SelectionState } from './use-selection-state.ts';

const inlineFormats = [
  { format: 'bold', icon: Bold },
  { format: 'italic', icon: Italic },
  { format: 'underline', icon: Underline },
  { format: 'strikethrough', icon: Strikethrough },
  { format: 'code', icon: Code },
] as const satisfies readonly { format: InlineFormat; icon: LucideIcon }[];

/** What the buttons show of the selection. */
export type ShownFormats = Pick<
  SelectionState,
  (typeof inlineFormats)[number]['format']
>;

export function FormatButtons({
  editor,
  selection,
  include,
}: {
  editor: LexicalEditor;
  selection: ShownFormats;
  include?: readonly InlineFormat[];
}) {
  const { formats } = useFirstMessages();
  const shown = inlineFormats.filter(
    ({ format }) =>
      (include?.includes(format) ?? true) && isFormatAllowed(editor, format)
  );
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
