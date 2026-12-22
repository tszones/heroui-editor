import type { EmailOptions } from './email-html.ts';
import { imageText, linkedText } from './email-media.ts';
import {
  type ReaderInput,
  type ReaderNode,
  readReaderDocument,
  stringOf,
} from './reader-json.ts';
import { nodeText } from './reader-text-content.ts';
import { normalizeUrl } from './url-policy.ts';

const words = (node: ReaderNode) => (node.children ?? []).map(inline).join('');

function inline(node: ReaderNode): string {
  if (node.type === 'link' || node.type === 'autolink') {
    const text = words(node);
    const url = normalizeUrl(stringOf(node.url));
    return url && !url.includes(text) ? `${text} (${url})` : url || text;
  }
  return node.children ? words(node) : nodeText(node);
}

const prefixLines = (text: string, first: string, rest = first) =>
  text
    .split('\n')
    .map((line, index) => `${index ? rest : first}${line}`.trimEnd())
    .join('\n');

function listText(list: ReaderNode): string {
  let number = Number(list.start) || 1;
  return (list.children ?? [])
    .map((item) => {
      const [first] = item.children ?? [];
      if (first?.type === 'list') return prefixLines(listText(first), '  ');
      const mark =
        list.listType === 'number'
          ? `${number++}. `
          : list.listType === 'check'
            ? `[${item.checked === true ? 'x' : ' '}] `
            : '- ';
      return prefixLines(words(item), mark, ' '.repeat(mark.length));
    })
    .join('\n');
}

const cellText = (cell: ReaderNode) =>
  blocksText(cell.children ?? []).replace(/\s+/g, ' ');

function blockText(node: ReaderNode): string {
  switch (node.type) {
    case 'list':
      return listText(node);
    case 'quote':
      return prefixLines(words(node), '> ');
    case 'horizontalrule':
      return '---';
    case 'image':
      return imageText(node);
    case 'attachment':
    case 'video':
    case 'media-embed':
      return linkedText(node);
    case 'table':
      return (node.children ?? [])
        .map((row) => (row.children ?? []).map(cellText).join(' | '))
        .join('\n');
  }
  const [first] = node.children ?? [];
  return first?.type === 'paragraph'
    ? blocksText(node.children ?? [])
    : inline(node);
}

const blocksText = (nodes: ReaderNode[]) =>
  nodes
    .map(blockText)
    .filter((text) => text.trim())
    .join('\n\n');

/** The same mail as `renderEmailHtml`, for programs that show no HTML. */
export function renderEmailText(
  document: ReaderInput,
  { signature, quote }: EmailOptions = {}
): string {
  return [
    blocksText(readReaderDocument(document).nodes),
    signature?.trim() && `-- \n${signature.trim()}`,
    quote && `${quote.intro}\n${prefixLines(quote.text.trim(), '> ')}`,
  ]
    .filter(Boolean)
    .join('\n\n');
}
