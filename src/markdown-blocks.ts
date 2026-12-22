import {
  $convertFromMarkdownString,
  type MultilineElementTransformer,
  TEXT_FORMAT_TRANSFORMERS,
  TEXT_MATCH_TRANSFORMERS,
  type Transformer,
} from '@lexical/markdown';
import {
  $createTableNodeWithDimensions,
  $isTableCellNode,
  $isTableNode,
  $isTableRowNode,
  TableCellNode,
  TableNode,
  TableRowNode,
} from '@lexical/table';
import { $getEditor } from 'lexical';
import { embedTransformer } from './embed.ts';
import { horizontalRuleTransformer } from './horizontal-rule.ts';
import { imageTransformer } from './image-markdown.ts';
import { figureTransformer } from './image-markdown-figure.ts';
import { codeTransformer } from './markdown-code.ts';
import { displayMath, inlineMath } from './markdown-equation.ts';
import { $readGrid, slotsOf } from './table-grid.ts';
import { maxColumns, maxRows } from './table-insert.ts';

/**
 * A cell keeps its pictures, formulas and code. Lists and headings stay as written,
 * because other Markdown puts plain `-` and `1.` in cells.
 */
const $cellTransformers = (divided: boolean): Transformer[] => {
  const editor = $getEditor();
  return [
    // An editor made of a few blocks may have tables without these.
    ...[
      ...(divided ? [horizontalRuleTransformer] : []),
      codeTransformer,
      figureTransformer,
      embedTransformer,
      imageTransformer,
      displayMath,
      inlineMath,
    ].filter((rule) => editor.hasNodes(rule.dependencies)),
    ...TEXT_FORMAT_TRANSFORMERS,
    ...TEXT_MATCH_TRANSFORMERS,
  ];
};

const fence = /^(`{3,})[^\n]*\n[\s\S]*?\n\1$/gm;

/** Parse a pipe-delimited line without splitting escaped pipes inside cells. */
function cells(line: string) {
  const trimmed = line.trim();
  if (!trimmed.startsWith('|') || !trimmed.endsWith('|')) return [];
  const values: string[] = [];
  let value = '';
  for (let i = 1; i < trimmed.length; i++) {
    const c = trimmed[i];
    if (c === '\\' && trimmed[i + 1] === '|') {
      value += '|';
      i++;
    } else if (c === '|') {
      values.push(value.trim());
      value = '';
    } else {
      value += c;
    }
  }
  return value ? [] : values;
}

export const tableTransformer: MultilineElementTransformer = {
  type: 'multiline-element',
  dependencies: [TableNode, TableRowNode, TableCellNode],
  regExpStart: /^\s*\|/,
  replace: () => false,
  handleImportAfterStartMatch({ lines, rootNode, startLineIndex: start }) {
    const headings = cells(lines[start]);
    const divider = cells(lines[start + 1] ?? '');
    if (
      !headings.length ||
      headings.length !== divider.length ||
      !divider.every((value) => /^:?-+:?$/.test(value))
    )
      return null;
    if (headings.length > maxColumns) return null;
    const rows = [headings];
    let end = start + 1;
    let oversized = false;
    while (end + 1 < lines.length) {
      const row = cells(lines[end + 1]);
      if (row.length !== headings.length) break;
      rows.push(row);
      end++;
      if (rows.length > maxRows) oversized = true;
    }
    if (oversized) return null;
    const table = $createTableNodeWithDimensions(rows.length, headings.length, {
      rows: true,
      columns: false,
    });
    rootNode.append(table);
    table
      .getChildren()
      .filter($isTableRowNode)
      .forEach((row, i) => {
        row
          .getChildren()
          .filter($isTableCellNode)
          .forEach((cell, j) => {
            const value = rows[i][j];
            if (!value) return;
            // Other Markdown puts a lone `---` in a cell that has no value.
            const lines = value.split('<br>');
            const divided = lines.length > 1;
            if (divided && !lines[0]) lines.shift();
            $convertFromMarkdownString(
              lines.join('\n'),
              $cellTransformers(divided),
              cell
            );
          });
      });
    return [true, end];
  },
  export(node, traverse, _selection, blocks) {
    if (!$isTableNode(node)) return null;
    const read = (cell: TableCellNode) =>
      (blocks ? blocks(cell) : traverse(cell))
        .trim()
        .replaceAll('|', '\\|')
        // Empty lines in code belong to it.
        .replace(fence, (code) => code.replaceAll('\n', '<br>'))
        .replace(/\n+/g, '<br>')
        .replace(/^---$/, '<br>---');
    // Markdown has no merged cells. The text goes first, and the rest is empty.
    const rows = slotsOf($readGrid(node)).map((line, y) =>
      line.map((cell, x) =>
        cell?.node && cell.start[0] === y && cell.start[1] === x
          ? read(cell.node)
          : ''
      )
    );
    if (!rows.length) return '';
    rows.splice(
      1,
      0,
      rows[0].map(() => '---')
    );
    return rows.map((row) => '| ' + row.join(' | ') + ' |').join('\n');
  },
};
