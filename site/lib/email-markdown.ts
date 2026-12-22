import {
  type EmailImage,
  readEmailImage,
  renderEmailImage,
} from './email-image.ts';
import { escapeHtml, renderInlineHtml } from './email-inline.ts';

export type EmailBlock =
  | { kind: 'paragraph'; text: string }
  | { kind: 'heading'; level: number; text: string }
  | { kind: 'list'; ordered: boolean; items: string[] }
  | { kind: 'quote'; blocks: EmailBlock[] }
  | { kind: 'code'; text: string }
  | { kind: 'image'; image: EmailImage }
  | { kind: 'rule' };

const FENCE = /^\s{0,3}(```+|~~~+)/;
const RULE = /^\s{0,3}([-*_])(?:\s*\1){2,}\s*$/;
const HEADING = /^\s{0,3}(#{1,6})\s+(.*)$/;
const QUOTE = /^\s{0,3}>\s?(.*)$/;
const BULLET = /^\s{0,6}[-*+]\s+(.*)$/;
const ORDERED = /^\s{0,6}\d+[.)]\s+(.*)$/;

const PARAGRAPH_STYLE =
  'margin:0 0 16px;font-size:16px;line-height:1.6;color:black;';
const LIST_STYLE = 'margin:0 0 16px;padding-left:24px;color:black;';
const ITEM_STYLE = 'margin:0 0 8px;font-size:16px;line-height:1.6;';
const QUOTE_STYLE =
  'margin:0 0 16px;padding:8px 16px;border-left:4px solid silver;color:dimgray;';
const CODE_STYLE =
  'margin:0 0 16px;padding:12px 16px;background-color:whitesmoke;border:1px solid gainsboro;border-radius:6px;overflow:auto;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:14px;line-height:1.5;color:black;white-space:pre-wrap;word-break:break-word;';
const RULE_STYLE = 'border:0;border-top:1px solid gainsboro;margin:24px 0;';
const HEADING_SIZES: Record<number, string> = {
  1: '28px',
  2: '24px',
  3: '20px',
  4: '18px',
  5: '16px',
  6: '16px',
};

type ListLine = { ordered: boolean; text: string };
type ReadResult<T> = { block: T; next: number };

function matchList(line: string): ListLine | null {
  const bullet = line.match(BULLET);
  if (bullet) return { ordered: false, text: bullet[1] };
  const ordered = line.match(ORDERED);
  return ordered ? { ordered: true, text: ordered[1] } : null;
}

function headingBlock(line: string): EmailBlock | null {
  const match = line.match(HEADING);
  if (!match) return null;
  const text = match[2].replace(/\s+#+\s*$/, '').trim();
  return { kind: 'heading', level: match[1].length, text };
}

function isBlockStart(line: string): boolean {
  return (
    FENCE.test(line) ||
    RULE.test(line) ||
    HEADING.test(line) ||
    QUOTE.test(line) ||
    readEmailImage(line) !== null ||
    matchList(line) !== null
  );
}

function isClosingFence(line: string, marker: string): boolean {
  const trimmed = line.trim();
  if (trimmed.length < marker.length) return false;
  return Array.from(trimmed).every((char) => char === marker[0]);
}

function readFence(
  lines: string[],
  start: number,
  marker: string
): ReadResult<EmailBlock> {
  const body: string[] = [];
  let index = start + 1;
  while (index < lines.length && !isClosingFence(lines[index], marker)) {
    body.push(lines[index]);
    index += 1;
  }
  return {
    block: { kind: 'code', text: body.join('\n') },
    next: index < lines.length ? index + 1 : index,
  };
}

function readQuote(
  lines: string[],
  start: number,
  depth: number
): ReadResult<EmailBlock> {
  const quoted: string[] = [];
  let index = start;
  while (index < lines.length) {
    const match = lines[index].match(QUOTE);
    if (!match) break;
    quoted.push(match[1]);
    index += 1;
  }
  const blocks =
    depth >= 8
      ? ([{ kind: 'paragraph', text: quoted.join('\n') }] as EmailBlock[])
      : parseEmailBlocks(quoted.join('\n'), depth + 1);
  return { block: { kind: 'quote', blocks }, next: index };
}

function readList(
  lines: string[],
  start: number
): ReadResult<EmailBlock> | null {
  const first = matchList(lines[start]);
  if (!first) return null;
  const items: string[] = [];
  let index = start;
  while (index < lines.length) {
    const current = matchList(lines[index]);
    if (!current || current.ordered !== first.ordered) break;
    items.push(current.text.trim());
    index += 1;
  }
  return {
    block: { kind: 'list', ordered: first.ordered, items },
    next: index,
  };
}

function readParagraph(lines: string[], start: number): ReadResult<EmailBlock> {
  const text: string[] = [];
  let index = start;
  while (index < lines.length && lines[index].trim() !== '') {
    if (index !== start && isBlockStart(lines[index])) break;
    text.push(lines[index].trim());
    index += 1;
  }
  if (text.length === 0) return readParagraph(lines, start + 1);
  return { block: { kind: 'paragraph', text: text.join('\n') }, next: index };
}

export function parseEmailBlocks(markdown: string, depth = 0): EmailBlock[] {
  const lines = markdown.replace(/\r\n?/g, '\n').split('\n');
  const blocks: EmailBlock[] = [];
  let index = 0;
  while (index < lines.length) {
    const line = lines[index];
    if (!line.trim()) {
      index += 1;
      continue;
    }
    const marker = line.match(FENCE)?.[1];
    if (marker) {
      const read = readFence(lines, index, marker);
      blocks.push(read.block);
      index = read.next;
      continue;
    }
    if (RULE.test(line)) {
      blocks.push({ kind: 'rule' });
      index += 1;
      continue;
    }
    const image = readEmailImage(line);
    if (image) {
      blocks.push({ kind: 'image', image });
      index += 1;
      continue;
    }
    const heading = headingBlock(line);
    if (heading) {
      blocks.push(heading);
      index += 1;
      continue;
    }
    if (QUOTE.test(line)) {
      const read = readQuote(lines, index, depth);
      blocks.push(read.block);
      index = read.next;
      continue;
    }
    const list = readList(lines, index);
    if (list) {
      blocks.push(list.block);
      index = list.next;
      continue;
    }
    const paragraph = readParagraph(lines, index);
    blocks.push(paragraph.block);
    index = paragraph.next;
  }
  return blocks;
}

function renderBlockHtml(block: EmailBlock): string {
  if (block.kind === 'paragraph') {
    return `<p style="${PARAGRAPH_STYLE}">${renderInlineHtml(block.text)}</p>`;
  }
  if (block.kind === 'heading') {
    const tag = `h${block.level}`;
    const size = HEADING_SIZES[block.level] ?? '16px';
    const style = `margin:0 0 16px;font-size:${size};line-height:1.25;font-weight:bold;color:black;`;
    return `<${tag} style="${style}">${renderInlineHtml(block.text)}</${tag}>`;
  }
  if (block.kind === 'list') {
    const tag = block.ordered ? 'ol' : 'ul';
    const items = block.items
      .map((item) => `<li style="${ITEM_STYLE}">${renderInlineHtml(item)}</li>`)
      .join('');
    return `<${tag} style="${LIST_STYLE}">${items}</${tag}>`;
  }
  if (block.kind === 'quote') {
    const inner = block.blocks.map(renderBlockHtml).join('');
    return `<blockquote style="${QUOTE_STYLE}">${inner}</blockquote>`;
  }
  if (block.kind === 'code') {
    return `<pre style="${CODE_STYLE}"><code style="font-family:inherit;font-size:inherit;">${escapeHtml(block.text)}</code></pre>`;
  }
  if (block.kind === 'image') return renderEmailImage(block.image);
  return `<hr style="${RULE_STYLE}">`;
}

export function renderEmailBlocksHtml(blocks: EmailBlock[]): string {
  return blocks.map(renderBlockHtml).join('');
}
