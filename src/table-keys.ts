import {
  $getTableCellNodeFromLexicalNode,
  $getTableNodeFromLexicalNodeOrThrow,
  $isTableCellNode,
  $isTableSelection,
  type TableSelection,
} from '@lexical/table';
import { mergeRegister } from '@lexical/utils';
import {
  $getRoot,
  $getSelection,
  $isRangeSelection,
  $setSelection,
  COMMAND_PRIORITY_CRITICAL,
  KEY_BACKSPACE_COMMAND,
  KEY_DELETE_COMMAND,
  KEY_DOWN_COMMAND,
  type LexicalEditor,
  type NodeKey,
} from 'lexical';

import { isBlockMenuKey } from './block-keys.ts';
import { isApplePlatform } from './platform.ts';
import { $areaOf } from './table-area.ts';
import { $clearCells } from './table-cells.ts';
import { $readGrid } from './table-grid.ts';

/** Empties the selected cells. They stay selected, for the next command. */
function $clearSelected(selection: TableSelection): boolean {
  const anchor = $getTableCellNodeFromLexicalNode(selection.anchor.getNode());
  if (!anchor) return false;
  const grid = $readGrid($getTableNodeFromLexicalNodeOrThrow(anchor));
  const { cells } = $areaOf(grid, anchor);
  // All cells together are the table, and Lexical removes it.
  if (cells.length === grid.cells.length) return false;
  $clearCells(cells.map(({ node }) => node).filter($isTableCellNode));
  $setSelection(selection.clone());
  return true;
}

/** A letter, or the first key of an accent or an input method. */
const isTyping = ({
  key,
  ctrlKey,
  metaKey,
  altKey,
  isComposing,
}: KeyboardEvent) =>
  !ctrlKey &&
  !metaKey &&
  // Option types signs on a Mac, such as @ on a German keyboard.
  (!altKey || isApplePlatform()) &&
  !isComposing &&
  (key.length === 1 || ['Dead', 'Process', 'Unidentified'].includes(key));

/** Typing over selected cells replaces the first one, as in a spreadsheet. */
function $writeInFirst(selection: TableSelection): void {
  const cell = $getTableCellNodeFromLexicalNode(selection.anchor.getNode());
  cell?.select(0, cell.getChildrenSize());
}

/** The keys to an end of the document, where the caret would follow them. */
function documentEnd(event: KeyboardEvent): 'start' | 'end' | null {
  const { key, ctrlKey, metaKey, altKey, shiftKey } = event;
  if (altKey || shiftKey || ctrlKey === metaKey) return null;
  const [start, end] = isApplePlatform()
    ? ['ArrowUp', 'ArrowDown']
    : ['Home', 'End'];
  if (isApplePlatform() !== metaKey) return null;
  return key === start ? 'start' : key === end ? 'end' : null;
}

/** Selected cells have no caret for the browser to move. */
function $leaveCells(event: KeyboardEvent): boolean {
  const end = documentEnd(event);
  if (!end) return false;
  event.preventDefault();
  if (end === 'start') $getRoot().selectStart();
  else $getRoot().selectEnd();
  return true;
}

/** Delete, typing and the menu shortcut while the caret or cells are in a table. */
export function registerTableKeys(
  editor: LexicalEditor,
  openMenu: (cell: NodeKey) => void
): () => void {
  const onDelete = (event: KeyboardEvent) => {
    const selection = $getSelection();
    if (!$isTableSelection(selection) || !$clearSelected(selection))
      return false;
    event.preventDefault();
    return true;
  };
  return mergeRegister(
    editor.registerCommand(
      KEY_BACKSPACE_COMMAND,
      onDelete,
      COMMAND_PRIORITY_CRITICAL
    ),
    editor.registerCommand(
      KEY_DELETE_COMMAND,
      onDelete,
      COMMAND_PRIORITY_CRITICAL
    ),
    editor.registerCommand(
      KEY_DOWN_COMMAND,
      (event) => {
        const selection = $getSelection();
        const isCells = $isTableSelection(selection);
        if (!isCells && !$isRangeSelection(selection)) return false;
        if (isBlockMenuKey(event)) {
          const cell = $getTableCellNodeFromLexicalNode(
            selection.anchor.getNode()
          );
          if (!cell || !editor.isEditable()) return false;
          event.preventDefault();
          openMenu(cell.getKey());
          return true;
        }
        if (!isCells) return false;
        if (isTyping(event)) $writeInFirst(selection);
        return $leaveCells(event);
      },
      COMMAND_PRIORITY_CRITICAL
    )
  );
}
