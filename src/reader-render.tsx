import { Fragment, type ReactElement, type ReactNode } from 'react';
import { imageBleed } from './block-classes.ts';
import { cn } from './cn.ts';
import { resolveEditorVariants } from './editor-variant-model.ts';
import {
  renderHeading,
  renderLane,
  renderList,
  renderListItem,
  renderParagraph,
  renderPullQuote,
  renderQuote,
  renderRegions,
  renderRule,
} from './reader-blocks.tsx';
import { renderCode } from './reader-code-block.tsx';
import { definitionIn, renderDefined } from './reader-defined.tsx';
import { settleReaderDirection } from './reader-direction.ts';
import { renderFile, renderVideo } from './reader-files.tsx';
import {
  renderCodeText,
  renderLink,
  renderRuby,
  renderText,
} from './reader-inline.tsx';
import {
  isBlockNode,
  type ReaderNode,
  readReaderDocument,
} from './reader-json.ts';
import {
  renderEmbed,
  renderEquation,
  renderFeedback,
  renderImage,
} from './reader-media.tsx';
import { resolveReaderMessages } from './reader-messages.ts';
import { headingIds } from './reader-outline.ts';
import type { ReaderScope, Render } from './reader-scope.ts';
import {
  renderCallout,
  renderCodeGroup,
  withCaption,
} from './reader-styled-blocks.tsx';
import {
  renderTable,
  renderTableCell,
  renderTableRow,
} from './reader-table.tsx';
import { captionParagraph, nodeText } from './reader-text-content.ts';
import type { ReaderOptions } from './reader-types.ts';
import { editorTheme } from './theme.ts';

/**
 * One entry per node type the editor saves. `tests/reader-coverage.test.ts`
 * compares this list with the nodes the editor registers.
 */
export const readerRenderers = {
  paragraph: renderParagraph,
  heading: renderHeading,
  quote: renderQuote,
  'pull-quote': renderPullQuote,
  list: renderList,
  listitem: renderListItem,
  code: renderCode,
  'code-highlight': renderCodeText,
  'code-group': renderCodeGroup,
  callout: renderCallout,
  table: renderTable,
  tablerow: renderTableRow,
  tablecell: renderTableCell,
  horizontalrule: renderRule,
  image: renderImage,
  video: renderVideo,
  attachment: renderFile,
  'media-embed': renderEmbed,
  equation: renderEquation,
  feedback: renderFeedback,
  ruby: renderRuby,
  split: renderRegions,
  'split-lane': renderLane,
  link: renderLink,
  autolink: renderLink,
  text: renderText,
  linebreak: () => <br />,
  tab: () => '\t',
} satisfies Record<string, Render>;

/** Unknown types show the text they hold, as a block or inside the line. */
const renderUnknown: Render = ({ node, parent, children }) => {
  const content = node.children ? children : nodeText(node);
  if (!node.children && !content) return null;
  const inBlockFlow =
    parent.type === 'root' ||
    parent.type === 'split-lane' ||
    parent.type === 'callout' ||
    parent.type === 'tablecell';
  if (inBlockFlow || node.children?.some(isBlockNode))
    return <div className={editorTheme.paragraph}>{content}</div>;
  return <span>{content}</span>;
};

function renderNode(
  node: ReaderNode,
  parent: ReaderNode,
  index: number,
  scope: ReaderScope
): ReactNode {
  const { components } = scope.options;
  const render: Render = definitionIn(node)
    ? renderDefined
    : Object.hasOwn(readerRenderers, node.type)
      ? readerRenderers[node.type as keyof typeof readerRenderers]
      : renderUnknown;
  const caption = captionParagraph(node);
  const inside = node.children ?? (caption && [caption]);
  const children = inside ? renderNodes(inside, node, scope) : null;
  const original = withCaption(
    node,
    render({ node, parent, index, children, scope })
  );
  const Component =
    components && Object.hasOwn(components, node.type)
      ? components[node.type]
      : undefined;
  if (!Component) return original;
  return (
    <Component node={node} original={original} id={scope.ids.get(node)}>
      {children}
    </Component>
  );
}

function renderNodes(
  nodes: ReaderNode[],
  parent: ReaderNode,
  scope: ReaderScope
): ReactNode {
  return nodes.map((node, index) => {
    const content = renderNode(node, parent, index, scope);
    if (content === null || typeof content === 'string') return content;
    return <Fragment key={index}>{content}</Fragment>;
  });
}

/** The one set of rules behind the React component and the HTML string. */
export function renderReader(
  document: unknown,
  options: ReaderOptions,
  interactive: boolean
): ReactElement {
  const { nodes, direction } = readReaderDocument(
    document,
    options.pending,
    options.extensions
  );
  settleReaderDirection(nodes, options.dir ?? direction ?? 'ltr');
  const variants = resolveEditorVariants(options.variants);
  const scope: ReaderScope = {
    options,
    messages: resolveReaderMessages(options.messages),
    ids: headingIds(nodes, options.idPrefix),
    interactive,
  };
  return (
    <div
      lang={options.lang}
      dir={options.dir ?? direction}
      className={cn(
        editorTheme.root,
        imageBleed,
        'text-base leading-7 [font-synthesis:style_weight] whitespace-pre-wrap wrap-break-word text-foreground',
        options.className
      )}
      data-editor-reader
      data-editor-variant-table={variants.table}
      data-editor-variant-heading={variants.heading}
    >
      {renderNodes(nodes, { type: 'root', children: nodes }, scope)}
    </div>
  );
}
