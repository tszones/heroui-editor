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
import { $getEditor, $isElementNode } from 'lexical';
import { embedTransformer } from './embed.ts';
import { footnoteTransformer } from './footnote-markdown.ts';
import { horizontalRuleTransformer } from './horizontal-rule-markdown.ts';
import { imageTransformer } from './image-markdown.ts';
import { figureTransformer } from './image-markdown-figure.ts';
import { codeTransformer } from './markdown-code.ts';
import { displayMath, inlineMath } from './markdown-equation.ts';
import { fileTransformer } from './markdown-files.ts';
import { nodeBlocks } from './node-blocks.ts';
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
      fileTransformer,
      displayMath,
      inlineMath,
      footnoteTransformer,
    ].filter((rule) => editor.hasNodes(rule.dependencies)),
    // Things in a sentence from `extensions`, which a cell holds as well.
    ...nodeBlocks(editor)
      .flatMap(({ markdown = [] }) => markdown)
      .filter((rule) => rule.type === 'text-match'),
    ...TEXT_FORMAT_TRANSFORMERS,
    ...TEXT_MATCH_TRANSFORMERS,
  ];
};

const fence = /^(`{3,})[^\n]*\n[\s\S]*?\n\1$/gm;

/** Parse a pipe-delimited line without splitting escaped pipes inside cells. */
function cells(line: string) {
  let trimmed = line.trim();
  if (!/(?<!\\)\|/.test(trimmed)) return [];
  // Many files leave out the first and the last bar.
  if (!trimmed.startsWith('|')) trimmed = `|${trimmed}`;
  if (!/(?<!\\)\|$/.test(trimmed)) trimmed += '|';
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

/** A code block in a cell opens a line of it. Anything else is inline code. */
function cellLines(value: string): string[] {
  const code = /(?<!`|(?<!\\)\\(?:\\\\)*)(`+)(?!`)[\s\S]*?(?<!`)\1(?!`)|<br>/g;
  return value
    .replace(code, (match, ticks: string | undefined, at: number) => {
      if (!ticks) return '\n';
      const isFence =
        ticks.length > 2 && /(?:^|<br>)$/.test(value.slice(0, at));
      return isFence ? match.replaceAll('<br>', '\n') : match;
    })
    .split('\n');
}

/** `:--` and the like are saved as the alignment of the text in each cell. */
function $align(cell: TableCellNode, divider: string) {
  const left = divider.startsWith(':');
  const format = divider.endsWith(':') ? (left ? 'center' : 'right') : 'left';
  if (!left && format === 'left') return;
  for (const block of cell.getChildren())
    if ($isElementNode(block) && !block.isInline()) block.setFormat(format);
}

/** Markdown aligns whole columns, so cells that differ leave it out. */
function dividerOf(column: readonly TableCellNode[]) {
  const formats = column.map((cell) => {
    const block = cell.getFirstChild();
    return $isElementNode(block) ? block.getFormatType() : '';
  });
  const [format] = formats;
  if (formats.some((other) => other !== format)) return '---';
  if (format === 'center') return ':-:';
  if (format === 'right') return '--:';
  return format === 'left' ? ':--' : '---';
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
      if (!row.length || row.length > headings.length) break;
      // A row may end early.
      while (row.length < headings.length) row.push('');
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
            if (!value) {
              $align(cell, divider[j]);
              return;
            }
            // Other Markdown puts a lone `---` in a cell that has no value.
            const lines = cellLines(value);
            const divided = lines.length > 1;
            if (divided && !lines[0]) lines.shift();
            $convertFromMarkdownString(
              lines.join('\n'),
              $cellTransformers(divided),
              cell
            );
            $align(cell, divider[j]);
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
    const grid = slotsOf($readGrid(node));
    const rows = grid.map((line, y) =>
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
      rows[0].map((_, x) =>
        dividerOf(grid.flatMap((line) => line[x]?.node ?? []))
      )
    );
    return rows.map((row) => '| ' + row.join(' | ') + ' |').join('\n');
  },
};
