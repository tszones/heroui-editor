import type { ReactNode } from 'react';
import { cn } from './cn.ts';
import { StaticCheckbox } from './reader-checkbox.tsx';
import { isBlockNode, type ReaderNode } from './reader-json.ts';
import { headingLevel } from './reader-outline.ts';
import type { Render } from './reader-scope.ts';
import { blockStyle, safeCssValue } from './reader-style.ts';
import { captionOf } from './reader-styled-blocks.tsx';
import { editorTheme } from './theme.ts';

const direction = (node: ReaderNode) =>
  node.direction === 'ltr' || node.direction === 'rtl'
    ? node.direction
    : undefined;

/** An empty line keeps its height, and so does a line break at the end. */
export function withLineEnd(node: ReaderNode, children: ReactNode): ReactNode {
  const last = node.children?.at(-1);
  if (last && last.type !== 'linebreak') return children;
  return (
    <>
      {children}
      <br />
    </>
  );
}

/** `<p>` and headings cannot hold blocks; a damaged document may still ask. */
const holdsBlocks = (node: ReaderNode) =>
  node.children?.some(isBlockNode) === true;

const textBlock =
  (tag: 'p' | 'blockquote', className: string | undefined): Render =>
  ({ node, children }) => {
    const Tag = tag === 'p' && holdsBlocks(node) ? 'div' : tag;
    return (
      <Tag className={className} style={blockStyle(node)} dir={direction(node)}>
        {withLineEnd(node, children)}
      </Tag>
    );
  };

export const renderParagraph = textBlock('p', editorTheme.paragraph);
export const renderQuote = textBlock('blockquote', editorTheme.quote);
export const renderPullQuote = textBlock('blockquote', editorTheme.pullQuote);

export const renderHeading: Render = (input) => {
  const { node, children, scope } = input;
  const level = headingLevel(node);
  if (!level) return renderParagraph(input);
  const Tag = holdsBlocks(node) ? 'div' : (`h${level}` as const);
  return (
    <Tag
      id={scope.ids.get(node)}
      className={editorTheme.heading?.[`h${level}`]}
      style={blockStyle(node)}
      dir={direction(node)}
    >
      {withLineEnd(node, children)}
    </Tag>
  );
};

const positive = (value: unknown, fallback: number) =>
  typeof value === 'number' && Number.isInteger(value) ? value : fallback;

export const renderList: Render = ({ node, children }) => {
  const numbered = node.listType === 'number' || node.tag === 'ol';
  const start = positive(node.start, 1);
  const props = { style: blockStyle(node), dir: direction(node) };
  if (!numbered)
    return (
      <ul className={editorTheme.list?.ul} {...props}>
        {children}
      </ul>
    );
  return (
    <ol
      className={editorTheme.list?.ol}
      start={start === 1 ? undefined : start}
      {...props}
    >
      {children}
    </ol>
  );
};

/** The number an item shows when it differs from the browser's own count. */
function itemValue(node: ReaderNode, parent: ReaderNode, index: number) {
  if (parent.listType !== 'number') return undefined;
  const previous = parent.children?.[index - 1];
  const shown = previous
    ? positive(previous.value, index) + 1
    : positive(parent.start, 1);
  const value = positive(node.value, shown);
  return value === shown ? undefined : value;
}

/** A task inside a bulleted or numbered list keeps its state under `$`. */
function taskState(node: ReaderNode, parent: ReaderNode): boolean | undefined {
  if (parent.listType === 'check') return node.checked === true;
  const state = node.$ as { listTaskItem?: unknown } | null | undefined;
  if (state?.listTaskItem === 'checked') return true;
  return state?.listTaskItem === 'unchecked' ? false : undefined;
}

export const renderListItem: Render = ({ node, parent, index, children }) => {
  const theme = editorTheme.list;
  const nested = node.children?.some((child) => child.type === 'list');
  const task = nested ? undefined : taskState(node, parent);
  return (
    <li
      className={cn(
        theme?.listitem,
        task === true && theme?.listitemChecked,
        task === false && theme?.listitemUnchecked,
        nested && theme?.nested?.listitem
      )}
      value={itemValue(node, parent, index)}
      style={blockStyle(node, false)}
      dir={direction(node)}
      data-editor-checklist-overlay={task === undefined ? undefined : 'true'}
    >
      {task === undefined ? null : (
        <span className="absolute start-px top-1.5 block size-4">
          <StaticCheckbox checked={task} />
        </span>
      )}
      {withLineEnd(node, children)}
    </li>
  );
};

export const renderRule: Render = () => <hr className={editorTheme.hr} />;

export const renderRegions: Render = ({ node, children }) => {
  const layout =
    node.layout === 'columns' ||
    node.layout === 'card' ||
    node.layout === 'collapsible'
      ? node.layout
      : 'split';
  const className = editorTheme[layout];
  if (layout === 'collapsible')
    return (
      <details className={className} open={node.open !== false}>
        {children}
      </details>
    );
  return <div className={className}>{children}</div>;
};

export const renderLane: Render = ({ node, parent, index, children }) => {
  const { layout } = parent;
  const title = index === 0 && (layout === 'card' || layout === 'collapsible');
  const Tag = title && layout === 'collapsible' ? 'summary' : 'div';
  return (
    <Tag
      className={cn(
        editorTheme.splitLane,
        title && 'font-semibold',
        Tag === 'summary' && 'cursor-pointer [&>p:first-child]:inline'
      )}
      dir={direction(node)}
    >
      {children}
    </Tag>
  );
};

const span = (value: unknown) =>
  Math.min(Math.max(positive(value, 1), 1), 1000);
const pixels = (value: unknown) =>
  typeof value === 'number' && value > 0 && value < 10000 ? value : undefined;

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
    >
      <table className={editorTheme.table}>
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

export const renderTableRow: Render = ({ node, children }) => (
  <tr dir={direction(node) ?? 'auto'} style={{ height: pixels(node.height) }}>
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
      dir={direction(node) ?? 'auto'}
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
