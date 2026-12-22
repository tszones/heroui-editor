import type { TextFormatType } from 'lexical';

import { blockSpecs } from './block-registry.ts';

/** Block ids come from the registry; there is no second list of strings. */
export type BlockType = string;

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
