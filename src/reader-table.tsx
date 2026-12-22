import { cn } from './cn.ts';
import { positive } from './reader-blocks.tsx';
import { directionOf } from './reader-direction.ts';
import type { ReaderNode } from './reader-json.ts';
import type { Render } from './reader-scope.ts';
import { blockStyle, safeCssValue } from './reader-style.ts';
import { captionOf } from './reader-text-content.ts';
import { coveredRows } from './table-frozen.ts';
import { editorTheme } from './theme.ts';

const span = (value: unknown) =>
  Math.min(Math.max(positive(value, 1), 1), 1000);
const pixels = (value: unknown) =>
  typeof value === 'number' && value > 0 && value < 10000 ? value : undefined;

/** Whether a table ends with its columns instead of filling the page. */
function fitsContent(node: ReaderNode): boolean {
  const state = node.$ as
    | { blockOptions?: { fitContent?: unknown } | null }
    | null
    | undefined;
  return state?.blockOptions?.fitContent === true;
}

/** Whether the first column stays in view while the others scroll. */
const isFrozen = (node: ReaderNode) => positive(node.frozenColumnCount, 0) > 0;

export const renderTable: Render = ({ node, children, scope }) => {
  const widths = Array.isArray(node.colWidths) ? node.colWidths : [];
  const caption = captionOf(node);
  return (
    <section
      className={editorTheme.tableScrollableWrapper}
      aria-label={scope.messages.table.label}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: Keyboard users scroll wide tables from here.
      tabIndex={0}
      data-scroll-shadow-mode="auto"
      data-block-options={fitsContent(node) ? 'fitContent=true' : undefined}
    >
      <table
        className={editorTheme.table}
        data-table-widths={widths.length ? '' : undefined}
        data-lexical-frozen-column={isFrozen(node) ? 'true' : undefined}
        dir={directionOf(node)}
      >
        {caption ? <caption>{caption}</caption> : null}
        {widths.length ? (
          <colgroup>
            {widths.map((width, index) => (
              <col key={index} style={{ width: pixels(width) }} />
            ))}
          </colgroup>
        ) : null}
        <tbody>{children}</tbody>
      </table>
    </section>
  );
};

/** Whether a cell from above takes the place of the first one in a row. */
function isCovered({ children: rows = [] }: ReaderNode, row: number): boolean {
  return coveredRows(
    rows.map(({ children = [] }) => span(children[0]?.rowSpan))
  )[row];
}

export const renderTableRow: Render = ({ node, parent, index, children }) => (
  <tr
    dir={directionOf(node)}
    style={{ height: pixels(node.height) }}
    data-covered={isFrozen(parent) && isCovered(parent, index) ? '' : undefined}
  >
    {children}
  </tr>
);

const verticalAligns = new Set(['top', 'middle', 'bottom']);

export const renderTableCell: Render = ({ node, children }) => {
  const header = positive(node.headerState, 0);
  const Tag = header ? 'th' : 'td';
  const align = node.verticalAlign as 'top' | 'middle' | 'bottom';
  return (
    <Tag
      className={cn(
        editorTheme.tableCell,
        header > 0 && editorTheme.tableCellHeader
      )}
      scope={header ? (header & 1 ? 'col' : 'row') : undefined}
      colSpan={span(node.colSpan) > 1 ? span(node.colSpan) : undefined}
      rowSpan={span(node.rowSpan) > 1 ? span(node.rowSpan) : undefined}
      dir={directionOf(node)}
      style={{
        ...blockStyle(node),
        width: pixels(node.width),
        backgroundColor: safeCssValue(node.backgroundColor),
        verticalAlign: verticalAligns.has(align) ? align : undefined,
      }}
    >
      {children}
    </Tag>
  );
};
