import { type LexicalEditor, REDO_COMMAND, UNDO_COMMAND } from 'lexical';
import { setBlockAlignment } from './block-align.ts';
import { toggleInlineFormat } from './block-commands.ts';
import { $readBlockFormat, type BlockAlignment } from './block-format.ts';
import { setBlockType } from './block-type-command.ts';
import type { BlockType, InlineFormat } from './blocks.ts';
import { clearInlineFormatting, readBlockType } from './clear-formatting.ts';
import { warnOld } from './deprecation.ts';
import type { EditorControlState } from './editor-control-store.ts';
import type { EditorMessages } from './editor-messages.tsx';
import { isFormatAllowed } from './format-access.ts';
import type { SelectionState } from './use-selection-state.ts';

const inlineCommands = {
  bold: 'bold',
  italic: 'italic',
  underline: 'underline',
  strikethrough: 'strikethrough',
  code: 'code',
  highlight: 'highlight',
  subscript: 'subscript',
  superscript: 'superscript',
} as const satisfies Record<string, InlineFormat>;

const blockCommands = {
  paragraph: 'paragraph',
  h1: 'h1',
  h2: 'h2',
  h3: 'h3',
  h4: 'h4',
  h5: 'h5',
  h6: 'h6',
  quote: 'quote',
  bullet: 'bullet',
  number: 'number',
  check: 'check',
  // `code` alone is the inline format.
  codeBlock: 'code',
} as const satisfies Record<string, BlockType>;

const alignCommands = {
  'align-start': 'start',
  'align-center': 'center',
  'align-end': 'end',
  'align-justify': 'justify',
} as const satisfies Record<string, BlockAlignment>;

type ToggleCommand =
  | keyof typeof inlineCommands
  | keyof typeof blockCommands
  | keyof typeof alignCommands;

/** What `EditorButton` can do by itself. */
export type EditorButtonCommand =
  | ToggleCommand
  | 'undo'
  | 'redo'
  | 'clearFormatting';

/** Second names from 0.5.0 and earlier. */
const oldCommands = {
  strike: 'strikethrough',
  'heading-1': 'h1',
  'heading-2': 'h2',
  'heading-3': 'h3',
  'heading-4': 'h4',
  'heading-5': 'h5',
  'heading-6': 'h6',
  blockquote: 'quote',
  bulletList: 'bullet',
  orderedList: 'number',
  checkList: 'check',
} as const satisfies Record<string, ToggleCommand>;

/** @deprecated Use `EditorButtonCommand`. */
export type EditorFormatCommand = ToggleCommand | keyof typeof oldCommands;
/** @deprecated Use `EditorButtonCommand`. */
export type EditorToolbarAction = 'undo' | 'redo' | 'clearFormatting';

/** The name a command goes by now. */
export function currentCommand(command: EditorFormatCommand): ToggleCommand {
  if (!Object.hasOwn(oldCommands, command)) return command as ToggleCommand;
  const current = oldCommands[command as keyof typeof oldCommands];
  warnOld(`The command '${command}'`, `'${current}'`);
  return current;
}

function lookup<T extends Record<string, string>>(
  table: T,
  command: string
): T[keyof T] | null {
  if (!Object.hasOwn(table, command)) return null;
  return table[command as keyof T];
}

function currentAlignment(editor: LexicalEditor): BlockAlignment | null {
  return editor.getEditorState().read(() => $readBlockFormat().alignment);
}

const commands: readonly string[] = [
  ...Object.keys(inlineCommands),
  ...Object.keys(blockCommands),
  ...Object.keys(alignCommands),
  'undo',
  'redo',
  'clearFormatting',
];

/** A misspelled command would be a button that does nothing. */
export function assertCommand(command: string) {
  if (!commands.includes(command))
    throw new Error(
      `[heroui-editor] EditorButton has no command "${command}". Use one of ${commands.join(', ')}, or pass \`label\` and \`onPress\`.`
    );
}

/** The block a command turns the text into, if it is about blocks. */
export function blockOfCommand(command: EditorButtonCommand): BlockType | null {
  return lookup(blockCommands, command);
}

/** False for a format that `formats` leaves out. */
export function offersCommand(
  editor: LexicalEditor,
  command: EditorButtonCommand
): boolean {
  const inline = lookup(inlineCommands, command);
  if (inline) return isFormatAllowed(editor, inline);
  return (
    lookup(alignCommands, command) === null ||
    isFormatAllowed(editor, 'alignment')
  );
}

/** Formats are on or off. Undo and the like only run. */
export function isToggleCommand(command: EditorButtonCommand): boolean {
  return (
    command !== 'undo' && command !== 'redo' && command !== 'clearFormatting'
  );
}

/** Whether the selection already has the formatting. */
export function isCommandActive(
  command: EditorButtonCommand,
  selection: SelectionState
): boolean {
  const inline = lookup(inlineCommands, command);
  if (inline) return selection[inline];
  const alignment = lookup(alignCommands, command);
  if (alignment) return selection.alignment === alignment;
  const block = blockOfCommand(command);
  return block !== null && selection.block === block;
}

export function isCommandDisabled(
  command: EditorButtonCommand,
  state: EditorControlState
): boolean {
  if (!state.editable) return true;
  if (command === 'undo') return !state.canUndo;
  if (command === 'redo') return !state.canRedo;
  return false;
}

export function commandLabel(
  command: EditorButtonCommand,
  messages: EditorMessages
): string {
  if (command === 'undo') return messages.commands.undo;
  if (command === 'redo') return messages.commands.redo;
  if (command === 'clearFormatting') return messages.moreFormats.clear;
  const inline = lookup(inlineCommands, command);
  if (inline) return messages.formats[inline];
  const alignment = lookup(alignCommands, command);
  if (alignment) return messages.alignments[alignment];
  const block = blockOfCommand(command);
  return (block && messages.blocks[block]) ?? command;
}

/** No-ops when the editor is not editable. */
export function runEditorCommand(
  editor: LexicalEditor,
  command: EditorButtonCommand
): void {
  if (!editor.isEditable()) return;
  if (command === 'undo') editor.dispatchCommand(UNDO_COMMAND, undefined);
  else if (command === 'redo') editor.dispatchCommand(REDO_COMMAND, undefined);
  else if (command === 'clearFormatting') clearInlineFormatting(editor);
  else toggleFormat(editor, command);
}

function toggleFormat(editor: LexicalEditor, command: ToggleCommand) {
  const inline = lookup(inlineCommands, command);
  if (inline) {
    toggleInlineFormat(editor, inline);
    return;
  }
  const alignment = lookup(alignCommands, command);
  if (alignment) {
    const current = currentAlignment(editor);
    setBlockAlignment(editor, current === alignment ? null : alignment);
    return;
  }
  const block = blockOfCommand(command);
  if (!block) return;
  const current = editor.getEditorState().read(readBlockType);
  setBlockType(editor, current === block ? 'paragraph' : block);
}
