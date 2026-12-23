import {
  $createTableCellNode,
  $createTableNode,
  $createTableRowNode,
  $getTableCellNodeFromLexicalNode,
  $getTableNodeFromLexicalNodeOrThrow,
  $isTableCellNode,
  $isTableNode,
  $isTableSelection,
  type TableCellNode,
  type TableNode,
} from '@lexical/table';
import { mergeRegister } from '@lexical/utils';
import {
  $addUpdateTag,
  $createParagraphNode,
  $createTextNode,
  $getSelection,
  $isElementNode,
  $isParagraphNode,
  $isRangeSelection,
  type BaseSelection,
  COMMAND_PRIORITY_LOW,
  type LexicalEditor,
  type LexicalNode,
  PASTE_COMMAND,
  PASTE_TAG,
  type PasteCommandType,
  SELECTION_INSERT_CLIPBOARD_NODES_COMMAND,
} from 'lexical';

import { $isBlock } from './is-block.ts';
import { $insertPastedNodes } from './paste-commands.ts';
import { $areaOf, $selectArea } from './table-area.ts';
import { $readGrid, $repairTable, $writeGrid } from './table-grid.ts';
import { pasteGrid } from './table-paste-grid.ts';
import { readCells } from './table-text.ts';

const $isBlank = (node: LexicalNode) =>
  $isParagraphNode(node) && node.isEmpty();

/** The table, when nothing else was copied along with it. */
function $onlyTable(nodes: readonly LexicalNode[]): TableNode | null {
  const full = nodes.filter((node) => !$isBlank(node));
  return full.length === 1 && $isTableNode(full[0]) ? full[0] : null;
}

/** The cell a selection is in, or its first one. */
function $cellOf(selection: BaseSelection): TableCellNode | null {
  if ($isTableSelection(selection))
    return $getTableCellNodeFromLexicalNode(selection.anchor.getNode());
  if (!$isRangeSelection(selection)) return null;
  const [anchor, focus] = [selection.anchor, selection.focus].map((point) =>
    $getTableCellNodeFromLexicalNode(point.getNode())
  );
  return anchor && focus && anchor.is(focus) ? anchor : null;
}

/** Text and inline content get a paragraph, as everywhere else in a cell. */
function $toBlocks(nodes: readonly LexicalNode[]): LexicalNode[] {
  const blocks: LexicalNode[] = [];
  let isOpen = false;
  for (const node of nodes) {
    if ($isBlock(node)) {
      blocks.push(node);
      isOpen = false;
      continue;
    }
    if (!isOpen) blocks.push($createParagraphNode());
    isOpen = true;
    const paragraph = blocks.at(-1);
    if ($isElementNode(paragraph)) paragraph.append(node);
  }
  return blocks;
}

const $tableOfOneCell = (nodes: readonly LexicalNode[]) =>
  $createTableNode().append(
    $createTableRowNode().append(
      $createTableCellNode().append(...$toBlocks(nodes))
    )
  );

/** A table inside a cell becomes lines of text, so that nothing is lost. */
function $flatten(table: TableNode): LexicalNode[] {
  return $readGrid(table).rows.flatMap((row) => {
    const line = $createParagraphNode();
    for (const cell of row?.getChildren() ?? []) {
      if (!$isTableCellNode(cell)) continue;
      if (cell.getPreviousSibling()) line.append($createTextNode('\t'));
      for (const [index, block] of cell.getChildren().entries()) {
        if (index > 0) line.append($createTextNode(' '));
        line.append(...($isElementNode(block) ? block.getChildren() : [block]));
      }
    }
    return line.isEmpty() ? [] : [line];
  });
}

/** Writes a copied table, or anything over selected cells, into a table. */
function $pasteIntoTable(
  editor: LexicalEditor,
  nodes: LexicalNode[],
  selection: BaseSelection
): boolean {
  const cell = $cellOf(selection);
  if (!cell) return false;
  const only = $onlyTable(nodes);
  if (!only && nodes.some($isTableNode)) {
    const flat = nodes.flatMap((node) =>
      $isTableNode(node) ? $flatten(node) : [node]
    );
    $insertPastedNodes(editor, selection, flat);
    return true;
  }
  const isCells = $isTableSelection(selection);
  if (!only && !isCells) return false;
  const pasted = only ?? $tableOfOneCell(nodes);
  $repairTable(pasted);
  const source = $readGrid(pasted);
  const [first] = source.cells;
  if (!isCells && source.cells.length === 1) {
    // One copied cell joins the text around the caret.
    $insertPastedNodes(editor, selection, first.node?.getChildren() ?? []);
    return true;
  }
  const table = $getTableNodeFromLexicalNodeOrThrow(cell);
  const grid = $readGrid(table);
  const region = pasteGrid(grid, source, $areaOf(grid, cell));
  $writeGrid(table, grid);
  $selectArea(table, grid, region);
  return true;
}

const $textCell = (text: string) =>
  $createTableCellNode().append(
    ...text.split('\n').map((line) => {
      const paragraph = $createParagraphNode();
      return line ? paragraph.append($createTextNode(line)) : paragraph;
    })
  );

/** Some programs only copy the text of their cells, with tabs between them. */
function $pasteText(editor: LexicalEditor, event: PasteCommandType): boolean {
  const data = 'clipboardData' in event ? event.clipboardData : null;
  const selection = $getSelection();
  if (!data || data.types.some((type) => type !== 'text/plain')) return false;
  if (!selection || !$cellOf(selection) || !editor.isEditable()) return false;
  const rows = readCells(data.getData('text/plain'));
  if (!rows) return false;
  const table = $createTableNode().append(
    ...rows.map((row) => $createTableRowNode().append(...row.map($textCell)))
  );
  event.preventDefault();
  $addUpdateTag(PASTE_TAG);
  return $pasteIntoTable(editor, [table], selection);
}

/**
 * Pastes over cells the way a spreadsheet does. Lexical's own version drops a
 * paste that holds more than a table, and tears cells that were merged.
 */
export const registerTablePaste = (editor: LexicalEditor): (() => void) =>
  mergeRegister(
    editor.registerCommand(
      SELECTION_INSERT_CLIPBOARD_NODES_COMMAND,
      ({ nodes, selection }) => $pasteIntoTable(editor, nodes, selection),
      COMMAND_PRIORITY_LOW
    ),
    editor.registerCommand(
      PASTE_COMMAND,
      (event) => $pasteText(editor, event),
      COMMAND_PRIORITY_LOW
    )
  );
