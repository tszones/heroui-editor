import {
  $convertFromMarkdownString,
  $convertToMarkdownString,
  type ElementTransformer,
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
import { $parseSerializedNode } from 'lexical';
import { $isCodeGroupNode, CodeGroupNode } from './code-group-node.ts';
import { embedTransformer } from './embed.ts';
import { horizontalRuleTransformer } from './horizontal-rule.ts';
import { ImageNode } from './image-node.tsx';
import { imageSource } from './image-source.ts';
import { codeTransformer } from './markdown-code.ts';
import { displayMath, inlineMath } from './markdown-equation.ts';
import { markdownTransformers } from './markdown-transformers.ts';
import {
  $isSplitBlockNode,
  $isSplitLaneNode,
  SplitBlockNode,
  SplitLaneNode,
} from './split-block.ts';
import { $readGrid, slotsOf } from './table-grid.ts';
import { maxColumns, maxRows } from './table-insert.ts';

/**
 * A cell keeps its pictures, formulas and code. Lists and headings stay as written,
 * because other Markdown puts plain `-` and `1.` in cells.
 */
const cellTransformers = (divided: boolean): Transformer[] => [
  ...(divided ? [horizontalRuleTransformer] : []),
  codeTransformer,
  embedTransformer,
  imageTransformer,
  displayMath,
  inlineMath,
  ...TEXT_FORMAT_TRANSFORMERS,
  ...TEXT_MATCH_TRANSFORMERS,
];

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
              cellTransformers(divided),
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

/** Markdown reads matched parentheses as part of an address. */
function hasBalancedParentheses(url: string): boolean {
  let depth = 0;
  for (const character of url) {
    if (character === '(') depth++;
    else if (character === ')' && --depth < 0) return false;
  }
  return depth === 0;
}

/** A standalone image is a document block. Inline text links still use LINK. */
export const imageTransformer: MultilineElementTransformer = {
  type: 'multiline-element',
  dependencies: [ImageNode],
  regExpStart: /^!\[((?:\\.|[^\]\\])*)\]\(([^\s]+)\)\s*$/,
  replace: () => false,
  handleImportAfterStartMatch({ rootNode, startMatch, startLineIndex }) {
    const src = imageSource(startMatch[2]);
    if (!src) return null;
    rootNode.append(
      // Use the registered image class, including a host's replacement.
      $parseSerializedNode({
        type: ImageNode.getType(),
        version: 1,
        src,
        altText: startMatch[1].replace(/\\([[\]\\])/g, '$1'),
      })
    );
    return [true, startLineIndex];
  },
  export(node) {
    if (!(node instanceof ImageNode)) return null;
    const { src, altText } = node.getImage();
    const alt = altText.replace(/[[\]\\]/g, '\\$&').replace(/[\n\r]/g, ' ');
    const spaced = src.replaceAll(' ', '%20');
    const url = hasBalancedParentheses(spaced)
      ? spaced
      : spaced.replaceAll('(', '%28').replaceAll(')', '%29');
    return '![' + alt + '](' + url + ')';
  },
};

/** Markdown has no tabs, so grouped code becomes one fence after another. */
export const codeGroupTransformer: ElementTransformer = {
  type: 'element',
  dependencies: [CodeGroupNode],
  regExp: /^$/,
  replace: () => false,
  export: (node) =>
    $isCodeGroupNode(node)
      ? $convertToMarkdownString(markdownTransformers, node).trim()
      : null,
};

/**
 * Split blocks export their lanes as consecutive blocks. Markdown has no
 * two-lane syntax, so importing the result gives two normal text blocks.
 */
export const splitTransformer: ElementTransformer = {
  type: 'element',
  dependencies: [SplitBlockNode, SplitLaneNode],
  regExp: /^$/,
  replace: () => false,
  export: (node) => {
    if (!$isSplitBlockNode(node)) return null;
    const lanes = node.getChildren().filter($isSplitLaneNode);
    return lanes
      .map((lane) =>
        $convertToMarkdownString(markdownTransformers, lane).trim()
      )
      .filter((text) => text.length > 0)
      .join('\n\n');
  },
};
