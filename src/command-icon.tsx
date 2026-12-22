import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Code,
  Highlighter,
  Italic,
  type LucideIcon,
  Redo2,
  RemoveFormatting,
  Strikethrough,
  Subscript,
  Superscript,
  Underline,
  Undo2,
} from 'lucide-react';
import { blockSpec } from './block-registry.ts';
import {
  blockOfCommand,
  type EditorButtonCommand,
} from './editor-toolbar-commands.ts';

const icons: Partial<Record<EditorButtonCommand, LucideIcon>> = {
  bold: Bold,
  italic: Italic,
  underline: Underline,
  strikethrough: Strikethrough,
  code: Code,
  highlight: Highlighter,
  subscript: Subscript,
  superscript: Superscript,
  'align-start': AlignLeft,
  'align-center': AlignCenter,
  'align-end': AlignRight,
  'align-justify': AlignJustify,
  undo: Undo2,
  redo: Redo2,
  clearFormatting: RemoveFormatting,
};

/** The icon the built-in toolbars use for a command. */
export function CommandIcon({ command }: { command: EditorButtonCommand }) {
  const block = blockOfCommand(command);
  const Icon = icons[command] ?? (block && blockSpec(block)?.icon);
  return Icon ? <Icon aria-hidden="true" className="size-4" /> : null;
}
