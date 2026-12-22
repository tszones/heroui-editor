import type { PendingExportMode } from './export-projection.ts';
import { type ReaderNode, readReaderDocument } from './reader-json.ts';
import { nodeText, textOf } from './reader-text-content.ts';
import { countWords, type DocumentStats, measureText } from './text-stats.ts';

const prose = new Set(['paragraph', 'quote', 'pull-quote', 'listitem']);
const containers = new Set(['list', 'split', 'split-lane']);

function proseOf(nodes: ReaderNode[], out: string[]) {
  for (const node of nodes) {
    const nested = node.children?.some((child) => child.type === 'list');
    if (prose.has(node.type) && !nested) out.push(nodeText(node));
    else if (containers.has(node.type) || nested)
      proseOf(node.children ?? [], out);
  }
}

export interface ExcerptOptions {
  /** Longest result in visible characters, without the ellipsis. */
  length?: number;
  pending?: PendingExportMode;
}

/**
 * Plain text from the start of the document, for cards and meta descriptions.
 * Headings, code, tables and embeds are skipped: they do not read as prose.
 */
export function documentExcerpt(
  document: unknown,
  { length = 160, pending }: ExcerptOptions = {}
): string {
  const parts: string[] = [];
  proseOf(readReaderDocument(document, pending).nodes, parts);
  const text = parts.join(' ').replace(/\s+/g, ' ').trim();
  const { characters, cutoff } = measureText(text, length);
  if (characters <= length) return text;
  const cut = text.slice(0, cutoff);
  // Finish the last whole word, unless that would drop most of the text.
  const space = cut.lastIndexOf(' ');
  const inWord = /[a-z0-9]/i.test(text[cutoff] ?? '') && /[a-z0-9]$/i.test(cut);
  const end = inWord && space > cutoff * 0.6 ? cut.slice(0, space) : cut;
  return end.replace(/[\s,;:，；：、]+$/u, '') + '…';
}

export interface DocumentReadingStats extends DocumentStats {
  /** Whole minutes, at least 1 for a document with words. */
  minutes: number;
}

/**
 * Words and characters match the editor's status bar. Reading speed is 400
 * characters a minute for Chinese, Japanese and Korean, 230 words otherwise.
 */
export function documentStats(
  document: unknown,
  options: { pending?: PendingExportMode } = {}
): DocumentReadingStats {
  const text = textOf(readReaderDocument(document, options.pending).nodes);
  const { cjk, other } = countWords(text);
  return {
    words: cjk + other,
    characters: measureText(text).characters,
    minutes: Math.ceil(cjk / 400 + other / 230),
  };
}
