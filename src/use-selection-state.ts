import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';

import { mergeRegister } from '@lexical/utils';
import {
  $getSelection,
  $isRangeSelection,
  CAN_REDO_COMMAND,
  CAN_UNDO_COMMAND,
  COMMAND_PRIORITY_LOW,
} from 'lexical';
import { useEffect, useState } from 'react';
import { readBlockType } from './block-commands.ts';
import {
  $readBlockFormat,
  type BlockAlignment,
  type BlockFormat,
} from './block-format.ts';
import type { BlockType, InlineFormat } from './blocks.ts';
import { $readCodeLanguage } from './code-block.ts';
import { $readLinkUrl } from './link-url.ts';
import { $selectedCell } from './table.ts';
import {
  $readTextStyle,
  emptyTextStyle,
  type TextStyleState,
} from './text-style.ts';

export interface SelectionState
  extends Record<InlineFormat, boolean>,
    TextStyleState {
  block: BlockType;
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
  linkUrl: null,
  alignment: null,
  indent: 0,
  codeLanguage: null,
  tableCellKey: null,
  ...emptyTextStyle,
};

const selectionKeys = Object.keys(emptySelection) as (keyof SelectionState)[];

export function readSelectionState(): SelectionState {
  const selection = $getSelection();
  const tableCellKey = $selectedCell()?.getKey() ?? null;
  if (!$isRangeSelection(selection)) return { ...emptySelection, tableCellKey };

  const format: BlockFormat = $readBlockFormat();
  const textStyle = $readTextStyle();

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
    block: readBlockType(),
    tableCellKey,
    linkUrl: $readLinkUrl(),
    alignment: format.alignment,
    indent: format.indent,
    codeLanguage: $readCodeLanguage(),
  };
}

/**
 * Mirrors the Lexical selection into React state so toolbar buttons can render
 * their pressed state without re-reading the editor on every render.
 */
export function useSelectionState() {
  const [editor] = useLexicalComposerContext();
  const [selection, setSelection] = useState<SelectionState>(() =>
    editor.getEditorState().read(readSelectionState)
  );
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);

  useEffect(
    () =>
      mergeRegister(
        editor.registerUpdateListener(({ editorState }) => {
          const next = editorState.read(readSelectionState);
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
