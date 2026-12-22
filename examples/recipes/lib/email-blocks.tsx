import type { ReaderBlockProps } from 'heroui-editor/reader';
import type { CSSProperties } from 'react';

const line = '1px solid #dddddd';
const gap = '0 0 16px';
const codeStyle: CSSProperties = {
  backgroundColor: '#f4f4f4',
  borderRadius: '6px',
  fontFamily: 'Menlo, Consolas, monospace',
  fontSize: '14px',
};
const headingSizes: Record<string, string> = { h1: '28px', h2: '22px' };

function align({ format }: ReaderBlockProps['node']) {
  return format === 'center' || format === 'right' ? format : undefined;
}

function Paragraph({ node, children }: ReaderBlockProps) {
  return (
    <p style={{ margin: gap, textAlign: align(node) }}>
      {node.children?.length ? children : <br />}
    </p>
  );
}

function Heading({ node, children }: ReaderBlockProps) {
  const Tag = node.tag === 'h1' || node.tag === 'h2' ? node.tag : 'h3';
  const fontSize = headingSizes[Tag] ?? '18px';
  const style = { margin: '28px 0 12px', fontSize, lineHeight: '1.3' };
  return <Tag style={{ ...style, textAlign: align(node) }}>{children}</Tag>;
}

function Quote({ children }: ReaderBlockProps) {
  const style = { margin: gap, paddingLeft: '16px', borderLeft: line };
  return <blockquote style={style}>{children}</blockquote>;
}

function List({ node, children }: ReaderBlockProps) {
  const Tag = node.listType === 'number' ? 'ol' : 'ul';
  return <Tag style={{ margin: gap, paddingLeft: '24px' }}>{children}</Tag>;
}

function ListItem({ node, children }: ReaderBlockProps) {
  const isTask = typeof node.checked === 'boolean';
  const holdsList = node.children?.some(({ type }) => type === 'list');
  const listStyle = isTask || holdsList ? 'none' : undefined;
  return (
    <li style={{ margin: '0 0 6px', listStyle }}>
      {isTask ? (node.checked ? '☑ ' : '☐ ') : null}
      {children}
    </li>
  );
}

/** `original` already has the bold, the color and the link of the text. */
function Text({ node, original }: ReaderBlockProps) {
  const format = Number(node.format) || 0;
  if (!format) return original;
  const lines = [format & 8 && 'underline', format & 4 && 'line-through'];
  return (
    <span
      style={{
        fontStyle: format & 2 ? 'italic' : undefined,
        textDecoration: lines.filter(Boolean).join(' ') || undefined,
        ...(format & 16 ? codeStyle : undefined),
      }}
    >
      {original}
    </span>
  );
}

function Code({ children }: ReaderBlockProps) {
  const style = { margin: gap, padding: '12px 16px', whiteSpace: 'pre-wrap' };
  return <pre style={{ ...codeStyle, ...style }}>{children}</pre>;
}

function Table({ children }: ReaderBlockProps) {
  const style = { width: '100%', margin: gap, borderCollapse: 'collapse' };
  return (
    <table style={style as CSSProperties}>
      <tbody>{children}</tbody>
    </table>
  );
}

function TableCell({ node, children }: ReaderBlockProps) {
  const Tag = node.headerState ? 'th' : 'td';
  return (
    <Tag
      colSpan={Number(node.colSpan) || 1}
      rowSpan={Number(node.rowSpan) || 1}
      style={{ padding: '12px 12px 0', border: line, textAlign: 'left' }}
    >
      {children}
    </Tag>
  );
}

function Callout({ original }: ReaderBlockProps) {
  const style = { margin: gap, padding: '16px 16px 0', border: line };
  return <div style={{ ...style, borderRadius: '8px' }}>{original}</div>;
}

const sides: Record<string, 'center' | 'right'> = {
  center: 'center',
  end: 'right',
};

/** Keeps the width, side, link and caption that the writer chose. */
function Image({ node, children }: ReaderBlockProps) {
  const { displayWidth, link } = node;
  const width = typeof displayWidth === 'number' ? `${displayWidth}%` : 'auto';
  const style = { width, maxWidth: '100%', height: 'auto' };
  // A mail has no address of its own, so `/photo.png` needs the site in front.
  const src = new URL(
    String(node.src),
    process.env.SITE_URL ?? 'http://localhost:3000'
  ).href;
  const picture = (
    <img src={src} alt={String(node.altText ?? '')} style={style} />
  );
  return (
    <div style={{ margin: gap, textAlign: sides[String(node.align)] }}>
      {/^https?:/.test(String(link)) ? (
        <a href={String(link)}>{picture}</a>
      ) : (
        picture
      )}
      {children ? (
        <div style={{ color: '#666666', fontSize: '14px' }}>{children}</div>
      ) : null}
    </div>
  );
}

/** Mail programs ignore stylesheets, so every block carries its own style. */
export const emailBlocks = {
  paragraph: Paragraph,
  heading: Heading,
  quote: Quote,
  'pull-quote': Quote,
  list: List,
  listitem: ListItem,
  text: Text,
  code: Code,
  table: Table,
  tablecell: TableCell,
  callout: Callout,
  image: Image,
  // Polls and ratings need the page.
  feedback: () => null,
  horizontalrule: () => (
    <hr style={{ margin: '24px 0', border: '0', borderTop: line }} />
  ),
};
