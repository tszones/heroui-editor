import type { ReactNode } from 'react';
import { cn } from './cn.ts';
import { numberingAttributes } from './list-number-style.ts';
import { StaticCheckbox } from './reader-checkbox.tsx';
import { directionOf } from './reader-direction.ts';
import { isBlockNode, type ReaderNode } from './reader-json.ts';
import { headingLevel } from './reader-outline.ts';
import type { Render } from './reader-scope.ts';
import { blockStyle } from './reader-style.ts';
import { plainLaneClass, regionLayout } from './region-dom.ts';
import { editorTheme } from './theme.ts';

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
const holdsBlocks = (node: ReaderNode): boolean =>
  node.children?.some((child) => isBlockNode(child) || holdsBlocks(child)) ===
  true;

const textBlock =
  (tag: 'p' | 'blockquote', className: string | undefined): Render =>
  ({ node, children }) => {
    const Tag = tag === 'p' && holdsBlocks(node) ? 'div' : tag;
    return (
      <Tag
        className={className}
        style={blockStyle(node)}
        dir={directionOf(node)}
      >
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
      dir={directionOf(node)}
    >
      {withLineEnd(node, children)}
    </Tag>
  );
};

export const positive = (value: unknown, fallback: number) =>
  typeof value === 'number' && Number.isInteger(value) ? value : fallback;

/** Saved under `$`, like the editor's other list settings. */
const savedNumbering = (node: ReaderNode) =>
  numberingAttributes(
    (node.$ as { numbering?: unknown } | null | undefined)?.numbering
  );

export const renderList: Render = ({ node, children }) => {
  const numbered = node.listType === 'number' || node.tag === 'ol';
  const start = positive(node.start, 1);
  const props = { style: blockStyle(node), dir: directionOf(node) };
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
      {...savedNumbering(node)}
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
      dir={directionOf(node)}
      data-editor-checklist-overlay={task === undefined ? undefined : 'true'}
    >
      {task === undefined ? (
        withLineEnd(node, children)
      ) : (
        // biome-ignore lint/a11y/noLabelWithoutControl: The checkbox inside gets its name from the words.
        <label className="contents">
          <span className="absolute start-px top-1.5 block size-4">
            <StaticCheckbox checked={task} />
          </span>
          {withLineEnd(node, children)}
        </label>
      )}
    </li>
  );
};

export const renderRule: Render = () => <hr className={editorTheme.hr} />;

export const renderRegions: Render = ({ node, children }) => {
  const layout = regionLayout(node.layout);
  const className = editorTheme[layout];
  if (layout === 'collapsible')
    return (
      <details
        className={className}
        open={node.open !== false}
        dir={directionOf(node)}
      >
        {children}
      </details>
    );
  return (
    <div className={className} dir={directionOf(node)}>
      {children}
    </div>
  );
};

export const renderLane: Render = ({ node, parent, index, children }) => {
  const { layout } = parent;
  const title = index === 0 && (layout === 'card' || layout === 'collapsible');
  const Tag = title && layout === 'collapsible' ? 'summary' : 'div';
  return (
    <Tag
      className={cn(
        layout === 'sideBySide' ? plainLaneClass : editorTheme.splitLane,
        title && 'font-semibold',
        Tag === 'summary' && 'cursor-pointer [&>p:first-child]:inline'
      )}
      dir={directionOf(node)}
    >
      {children}
    </Tag>
  );
};
