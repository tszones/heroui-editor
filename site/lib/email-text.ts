import { emailImageText } from './email-image.ts';
import {
  type LinkMatch,
  readAutoLink,
  readCode,
  readEmphasis,
  readLink,
  safeLinkUrl,
} from './email-inline.ts';
import type { EmailBlock } from './email-markdown.ts';

function linkText(link: LinkMatch): string {
  const label = renderInlineText(link.label, false);
  const href = safeLinkUrl(link.url);
  if (!href) return label;
  return label === href ? href : `${label} (${href})`;
}

function readInlineTextToken(
  text: string,
  index: number,
  allowLinks: boolean,
  depth: number
): { value: string; next: number } | null {
  const char = text[index];
  if (char === '`') {
    const code = readCode(text, index);
    if (code) return { value: code.content, next: code.end };
  }
  if (char === '!' && text[index + 1] === '[') {
    const image = readLink(text, index + 1);
    if (image) return { value: image.label, next: image.end };
  }
  if (char === '[' && allowLinks) {
    const link = readLink(text, index);
    if (link) return { value: linkText(link), next: link.end };
  }
  if (char === '<' && allowLinks) {
    const auto = readAutoLink(text, index);
    if (auto) return { value: auto.label, next: auto.end };
  }
  if (depth < 8 && (char === '*' || char === '_')) {
    const emphasis = readEmphasis(text, index);
    if (emphasis) {
      return {
        value: renderInlineText(emphasis.content, allowLinks, depth + 1),
        next: emphasis.end,
      };
    }
  }
  return null;
}

export function renderInlineText(
  text: string,
  allowLinks = true,
  depth = 0
): string {
  const out: string[] = [];
  let index = 0;
  while (index < text.length) {
    const char = text[index];
    if (
      char === '\\' &&
      index + 1 < text.length &&
      /[\\`*_{}[\]()#+\-.!>]/.test(text[index + 1])
    ) {
      out.push(text[index + 1]);
      index += 2;
      continue;
    }
    const token = readInlineTextToken(text, index, allowLinks, depth);
    if (token) {
      out.push(token.value);
      index = token.next;
      continue;
    }
    out.push(char);
    index += 1;
  }
  return out.join('');
}

function renderBlockText(block: EmailBlock): string {
  if (block.kind === 'paragraph' || block.kind === 'heading') {
    return renderInlineText(block.text);
  }
  if (block.kind === 'list') {
    return block.items
      .map((item, index) => {
        const prefix = block.ordered ? `${index + 1}. ` : '- ';
        return prefix + renderInlineText(item);
      })
      .join('\n');
  }
  if (block.kind === 'quote') {
    const inner = block.blocks.map(renderBlockText).join('\n\n');
    return inner
      .split('\n')
      .map((line) => (line ? `> ${line}` : '>'))
      .join('\n');
  }
  if (block.kind === 'code') return block.text;
  if (block.kind === 'image') return emailImageText(block.image);
  return '---';
}

export function renderEmailBlocksText(blocks: EmailBlock[]): string {
  return blocks.map(renderBlockText).join('\n\n');
}
