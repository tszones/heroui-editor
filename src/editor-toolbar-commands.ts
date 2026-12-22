import { type LexicalEditor, REDO_COMMAND, UNDO_COMMAND } from 'lexical';
import {
  applyBlockType,
  clearInlineFormatting,
  readBlockType,
  toggleInlineFormat,
} from './block-commands.ts';
import {
  $readBlockFormat,
  type BlockAlignment,
  setBlockAlignment,
} from './block-format.ts';
import type { BlockType, InlineFormat } from './blocks.ts';
import type { EditorControlState } from './editor-control-store.ts';
import type { EditorMessages } from './editor-messages.tsx';
import type { SelectionState } from './use-selection-state.ts';

const inlineCommands = {
  bold: 'bold',
  italic: 'italic',
  underline: 'underline',
  strike: 'strikethrough',
  strikethrough: 'strikethrough',
  code: 'code',
  highlight: 'highlight',
  subscript: 'subscript',
  superscript: 'superscript',
} as const satisfies Record<string, InlineFormat>;

const blockCommands = {
  paragraph: 'paragraph',
  'heading-1': 'h1',
  h1: 'h1',
  'heading-2': 'h2',
  h2: 'h2',
  'heading-3': 'h3',
  h3: 'h3',
  'heading-4': 'h4',
  h4: 'h4',
  'heading-5': 'h5',
  h5: 'h5',
  'heading-6': 'h6',
  h6: 'h6',
  blockquote: 'quote',
  quote: 'quote',
  bulletList: 'bullet',
  bullet: 'bullet',
  orderedList: 'number',
  number: 'number',
  checkList: 'check',
  check: 'check',
  codeBlock: 'code',
} as const satisfies Record<string, BlockType>;

const alignCommands = {
  'align-start': 'start',
  'align-center': 'center',
  'align-end': 'end',
  'align-justify': 'justify',
} as const satisfies Record<string, BlockAlignment>;

/** Formatting commands understood by `EditorToggleButton`. */
export type EditorFormatCommand =
  | keyof typeof inlineCommands
  | keyof typeof blockCommands
  | keyof typeof alignCommands;

/** Built-in actions understood by `EditorActionButton`. */
export type EditorToolbarAction = 'undo' | 'redo' | 'clearFormatting';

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

/** Whether the selection already has this formatting command applied. */
export function isFormatCommandActive(
  command: EditorFormatCommand,
  selection: SelectionState
): boolean {
  const inline = lookup(inlineCommands, command);
  if (inline) return selection[inline];
  const alignment = lookup(alignCommands, command);
  if (alignment) return selection.alignment === alignment;
  const block = lookup(blockCommands, command);
  return block ? selection.block === block : false;
}

/** Runs a formatting command. No-ops when the editor is not editable. */
export function runFormatCommand(
  editor: LexicalEditor,
  command: EditorFormatCommand
): void {
  if (!editor.isEditable()) return;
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
  const block = lookup(blockCommands, command);
  if (!block) return;
  const current = editor.getEditorState().read(readBlockType);
  applyBlockType(
    editor,
    current === block && block !== 'paragraph' ? 'paragraph' : block
  );
}

export function formatCommandLabel(
  command: EditorFormatCommand,
  messages: EditorMessages
): string {
  const inline = lookup(inlineCommands, command);
  if (inline) return messages.formats[inline];
  const alignment = lookup(alignCommands, command);
  if (alignment) return messages.alignments[alignment];
  const block = lookup(blockCommands, command);
  return block ? (messages.blocks[block] ?? command) : command;
}

export function toolbarActionLabel(
  action: EditorToolbarAction,
  messages: EditorMessages
): string {
  if (action === 'undo') return messages.commands.undo;
  if (action === 'redo') return messages.commands.redo;
  return messages.moreFormats.clear;
}

export function isToolbarActionDisabled(
  action: EditorToolbarAction,
  state: EditorControlState
): boolean {
  if (!state.editable) return true;
  if (action === 'undo') return !state.canUndo;
  if (action === 'redo') return !state.canRedo;
  return false;
}

/** Runs undo, redo, or clear formatting. No-ops when not editable. */
export function runToolbarAction(
  editor: LexicalEditor,
  action: EditorToolbarAction
): void {
  if (!editor.isEditable()) return;
  if (action === 'undo') {
    editor.dispatchCommand(UNDO_COMMAND, undefined);
    return;
  }
  if (action === 'redo') {
    editor.dispatchCommand(REDO_COMMAND, undefined);
    return;
  }
  clearInlineFormatting(editor);
}
