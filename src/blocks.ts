import type { TextFormatType } from 'lexical';

import { blockSpecs } from './block-registry.ts';

/** Blocks that text can turn into, and the ids of blocks a host adds. */
export type BlockType =
  | 'paragraph'
  | 'h1'
  | 'h2'
  | 'h3'
  | 'h4'
  | 'h5'
  | 'h6'
  | 'bullet'
  | 'number'
  | 'check'
  | 'quote'
  | 'pullQuote'
  | 'code'
  | 'callout'
  | 'split'
  | 'columns'
  | 'sideBySide'
  | 'card'
  | 'collapsible'
  // Keeps completion for the names above while any other string is accepted.
  | (string & Record<never, never>);

export const blockLabels: Record<string, string> = Object.fromEntries(
  blockSpecs.map((spec) => [spec.id, spec.label])
);

export type InlineFormat = Extract<
  TextFormatType,
  | 'bold'
  | 'italic'
  | 'underline'
  | 'strikethrough'
  | 'code'
  | 'highlight'
  | 'subscript'
  | 'superscript'
>;
