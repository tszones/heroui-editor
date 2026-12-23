import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Locale } from '../i18n/config.ts';
import { docFile } from './doc-file.ts';

export type FaqEntry = { question: string; answer: string };

const root = fileURLToPath(new URL('../../', import.meta.url));

/** Markdown/MDX heading anchor suffixes are for links, not visible copy. */
const explicitId = /\s*\\?\{#[\w-]+\}\s*$/;

function decodeEntities(text: string): string {
  return text.replace(
    /&(?:amp|lt|gt|quot|apos|#39|#x27);/g,
    (entity: string) => {
      switch (entity) {
        case '&amp;':
          return '&';
        case '&lt;':
          return '<';
        case '&gt;':
          return '>';
        case '&quot;':
          return '"';
        default:
          return "'";
      }
    }
  );
}

/** The words a reader sees, with Markdown links, code ticks and emphasis removed. */
function inlineText(source: string): string {
  const code: string[] = [];
  let text = source.replace(/`+([^`]*)`+/g, (_match, value: string) => {
    code.push(value);
    return `\u0000${code.length - 1}\u0000`;
  });
  text = text
    .replace(/!?\[([^\]]*)\]\((?:[^()]|\([^)]*\))*\)/g, '$1')
    .replace(/<((?:https?:\/\/|mailto:)[^>]+)>/g, '$1')
    .replace(/<\/?[A-Za-z][^>]*>/g, '')
    .replace(/\\([\\`*_[\]{}()#+\-.!>])/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/~~([^~]+)~~/g, '$1')
    .replace(/(^|[^\w*])\*([^*\n]+)\*(?=[^\w*]|$)/g, '$1$2');
  return decodeEntities(text)
    .replace(/\u0000(\d+)\u0000/g, (_match, index: string) => code[Number(index)] ?? '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Reads the FAQ headings and the paragraphs under them from the same MDX
 * source that renders the page, so structured data never drifts from the copy.
 */
export function faqEntriesFromSource(source: string): FaqEntry[] {
  const entries: FaqEntry[] = [];
  let question: string | undefined;
  let paragraphs: string[] = [];
  let lines: string[] = [];
  let fence = '';

  const flushParagraph = () => {
    if (question === undefined || lines.length === 0) return;
    const text = inlineText(lines.join(' '));
    if (text) paragraphs.push(text);
    lines = [];
  };
  const flushEntry = () => {
    flushParagraph();
    if (question !== undefined) {
      entries.push({
        question,
        answer: paragraphs.filter(Boolean).join('\n\n'),
      });
    }
    question = undefined;
    paragraphs = [];
  };

  for (const raw of source.split('\n')) {
    const marker = raw.match(/^\s*(`{3,}|~{3,})/)?.[1];
    if (marker) {
      if (!fence) fence = marker;
      else if (marker[0] === fence[0] && marker.length >= fence.length)
        fence = '';
      else if (question !== undefined) lines.push(raw.trim());
      continue;
    }
    if (fence) {
      if (question !== undefined) lines.push(raw.trim());
      continue;
    }
    const heading = raw.match(/^(#{1,6})\s+(.+?)\s*$/);
    if (heading) {
      flushEntry();
      if (heading[1].length === 3) {
        question = inlineText(heading[2].replace(explicitId, ''));
        paragraphs = [];
        lines = [];
      }
      continue;
    }
    if (question === undefined) continue;
    if (!raw.trim()) {
      flushParagraph();
      continue;
    }
    lines.push(raw.trim());
  }
  flushEntry();
  return entries;
}

/** FAQ entries of one language, taken from the rendered guide's source file. */
export function faqEntries(locale: Locale): FaqEntry[] {
  return faqEntriesFromSource(
    readFileSync(join(root, docFile(locale, 'faq')), 'utf8')
  );
}
