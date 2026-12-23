import type { BlockId } from './block-access.ts';
import type { FormatId } from './format-access.ts';

/**
 * For documents saved as Markdown: only what `exportMarkdown` writes and
 * `importMarkdown` reads back the same. Spread it: `<Editor {...markdownOnly} />`.
 */
export const markdownOnly = {
  blocks: [
    'h1',
    'h2',
    'h3',
    'h4',
    'h5',
    'h6',
    'bullet',
    'number',
    'check',
    'quote',
    'code',
    'callout',
    'table',
    'image',
    'video',
    'file',
    'divider',
    'date',
    'emoji',
    'equation',
    'embed',
    'dictation',
  ],
  formats: ['bold', 'italic', 'strikethrough', 'code', 'highlight', 'link'],
} as const satisfies {
  blocks: readonly BlockId[];
  formats: readonly FormatId[];
};
