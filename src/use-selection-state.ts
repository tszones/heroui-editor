import { $isTableSelection, type TableSelection } from '@lexical/table';
import { mergeRegister } from '@lexical/utils';
import {
  $getSelection,
  $isNodeSelection,
  $isRangeSelection,
  CAN_REDO_COMMAND,
  CAN_UNDO_COMMAND,
  COMMAND_PRIORITY_LOW,
  type EditorState,
} from 'lexical';
import { useEffect, useState } from 'react';
import { $readSelectedBlocks } from './block-commands.ts';
import {
  $readBlockFormat,
  type BlockAlignment,
  type BlockFormat,
} from './block-format.ts';
import { $sharedBlockFormats } from './block-text-formats.ts';
import type { BlockType, InlineFormat } from './blocks.ts';
import { $readCodeLanguage } from './code-block.ts';
import { $readLinkUrl } from './link-url.ts';
import { $selectedCell } from './table-insert.ts';
import {
  $readTextStyle,
  emptyTextStyle,
  type TextStyleState,
} from './text-style.ts';
import { undoStateOf } from './undo-state.ts';
import { useEditorComposer } from './use-editor-instance.ts';

/**
 * What the selection covers. `cells` is a range of table cells, `node` a
 * selected image or embed, and `code` text inside a code block.
 */
export type SelectionKind = 'none' | 'text' | 'code' | 'cells' | 'node';

export interface SelectionState
  extends Record<InlineFormat, boolean>,
    TextStyleState {
  /** Type of the first selected block. */
  block: BlockType;
  /** True when the selection covers blocks of different types. */
  blockMixed: boolean;
  /** True when the selection stays inside one top-level block. */
  singleBlock: boolean;
  kind: SelectionKind;
  linkUrl: string | null;
  alignment: BlockAlignment | null;
  indent: number;
  codeLanguage: string | null;
  tableCellKey: string | null;
}

const emptySelection: SelectionState = {
  bold: false,
  italic: false,
  underline: false,
  strikethrough: false,
  code: false,
  highlight: false,
  subscript: false,
  superscript: false,
  block: 'paragraph',
  blockMixed: false,
  singleBlock: true,
  kind: 'none',
  linkUrl: null,
  alignment: null,
  indent: 0,
  codeLanguage: null,
  tableCellKey: null,
  ...emptyTextStyle,
};

const selectionKeys = Object.keys(emptySelection) as (keyof SelectionState)[];

function $readCells(selection: TableSelection): Partial<SelectionState> {
  return {
    kind: 'cells',
    bold: selection.hasFormat('bold'),
    italic: selection.hasFormat('italic'),
    underline: selection.hasFormat('underline'),
    strikethrough: selection.hasFormat('strikethrough'),
    code: selection.hasFormat('code'),
    highlight: selection.hasFormat('highlight'),
    subscript: selection.hasFormat('subscript'),
    superscript: selection.hasFormat('superscript'),
  };
}

export function readSelectionState(): SelectionState {
  const selection = $getSelection();
  const tableCellKey = $selectedCell()?.getKey() ?? null;
  if ($isTableSelection(selection))
    return { ...emptySelection, ...$readCells(selection), tableCellKey };
  if (!$isRangeSelection(selection)) {
    const kind = $isNodeSelection(selection) ? 'node' : 'none';
    // Whole blocks are a selection of nodes, and they have text to format.
    return { ...emptySelection, ...$sharedBlockFormats(), kind, tableCellKey };
  }

  const format: BlockFormat = $readBlockFormat();
  const textStyle = $readTextStyle();
  const blocks = $readSelectedBlocks();

  return {
    ...textStyle,
    bold: selection.hasFormat('bold'),
    italic: selection.hasFormat('italic'),
    underline: selection.hasFormat('underline'),
    strikethrough: selection.hasFormat('strikethrough'),
    code: selection.hasFormat('code'),
    highlight: selection.hasFormat('highlight'),
    subscript: selection.hasFormat('subscript'),
    superscript: selection.hasFormat('superscript'),
    block: blocks.type,
    blockMixed: blocks.mixed,
    singleBlock: blocks.single,
    kind: blocks.type === 'code' && !blocks.mixed ? 'code' : 'text',
    tableCellKey,
    linkUrl: $readLinkUrl(),
    alignment: format.alignment,
    indent: format.indent,
    codeLanguage: $readCodeLanguage(),
  };
}

const states = new WeakMap<EditorState, SelectionState>();

/** Several listeners ask after every change, and a long selection is slow to read. */
export function selectionStateOf(state: EditorState): SelectionState {
  const known = states.get(state);
  if (known) return known;
  const next = state.read(readSelectionState);
  states.set(state, next);
  return next;
}

/**
 * Mirrors the Lexical selection into React state so toolbar buttons can render
 * their pressed state without re-reading the editor on every render.
 */
export function useSelectionState() {
  const editor = useEditorComposer();
  const [selection, setSelection] = useState<SelectionState>(() =>
    selectionStateOf(editor.getEditorState())
  );
  const [canUndo, setCanUndo] = useState(
    () => undoStateOf(editor)?.canUndo ?? false
  );
  const [canRedo, setCanRedo] = useState(
    () => undoStateOf(editor)?.canRedo ?? false
  );

  useEffect(
    () =>
      mergeRegister(
        editor.registerUpdateListener(({ editorState }) => {
          const next = selectionStateOf(editorState);
          setSelection((current) =>
            selectionKeys.every((key) => current[key] === next[key])
              ? current
              : next
          );
        }),
        editor.registerCommand(
          CAN_UNDO_COMMAND,
          (payload) => {
            setCanUndo(payload);
            return false;
          },
          COMMAND_PRIORITY_LOW
        ),
        editor.registerCommand(
          CAN_REDO_COMMAND,
          (payload) => {
            setCanRedo(payload);
            return false;
          },
          COMMAND_PRIORITY_LOW
        )
      ),
    [editor]
  );

  return { selection, canUndo, canRedo };
}
