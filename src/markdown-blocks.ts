import {
  $convertFromMarkdownString,
  $convertToMarkdownString,
  type ElementTransformer,
  type MultilineElementTransformer,
  TEXT_FORMAT_TRANSFORMERS,
  TEXT_MATCH_TRANSFORMERS,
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
import { ImageNode } from './image-node.tsx';
import { imageSource } from './image-source.ts';
import { markdownTransformers } from './markdown-transformers.ts';
import {
  $isSplitBlockNode,
  $isSplitLaneNode,
  SplitBlockNode,
  SplitLaneNode,
} from './split-block.ts';
import { maxColumns, maxRows } from './table-insert.ts';

const inline = [...TEXT_FORMAT_TRANSFORMERS, ...TEXT_MATCH_TRANSFORMERS];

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
            if (value)
              $convertFromMarkdownString(
                value.replaceAll('<br>', '\n'),
                inline,
                cell
              );
          });
      });
    return [true, end];
  },
  export(node, traverse, _selection, blocks) {
    if (!$isTableNode(node)) return null;
    const rows = node
      .getChildren()
      .filter($isTableRowNode)
      .map((row) =>
        row
          .getChildren()
          .filter($isTableCellNode)
          .map((cell) =>
            (blocks ? blocks(cell) : traverse(cell))
              .trim()
              .replaceAll('|', '\\|')
              .replace(/\n+/g, '<br>')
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
    const url = src
      .replaceAll(' ', '%20')
      .replaceAll('(', '%28')
      .replaceAll(')', '%29');
    return '![' + alt + '](' + url + ')';
  },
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
