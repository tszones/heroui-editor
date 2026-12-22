import type { SerializedEditorState, SerializedLexicalNode } from 'lexical';
import type { MigrationNote, MigrationReport } from './report.ts';

/** Saved nodes as plain data. Nothing here needs an editor or a browser. */
export type JsonNode = SerializedLexicalNode & {
  [key: string]: unknown;
  children?: JsonNode[];
};

export interface MigrationOptions {
  /**
   * Rewrites an address before it is checked, for example to point images at
   * your new storage. Return nothing to keep the address.
   */
  resolveUrl?: (
    url: string,
    kind: 'image' | 'link' | 'video'
  ) => string | null | undefined;
  /**
   * Decides what a custom embed becomes: text, or the saved form of a node you
   * register. Return nothing for the default.
   */
  convertEmbed?: (
    name: string,
    value: unknown
  ) => string | SerializedLexicalNode | null | undefined;
}

export interface MigrationResult {
  /** Pass this to `defaultValue`, or save it. */
  state: SerializedEditorState;
  /** Everything that was removed or changed. Empty when nothing was. */
  notes: MigrationNote[];
}

export interface MigrationContext {
  options: MigrationOptions;
  report: MigrationReport;
}

export type BlockAlign = '' | 'left' | 'center' | 'right' | 'justify';

export interface BlockLook {
  align?: BlockAlign;
  indent?: number;
  direction?: 'ltr' | 'rtl' | null;
}

const alignments = new Set(['left', 'center', 'right', 'justify']);

/** Alignment, indent and direction as the editor saves them. */
export function blockLook(
  align: unknown,
  indent?: unknown,
  direction?: unknown
): BlockLook {
  return {
    align: alignments.has(String(align)) ? (align as BlockAlign) : '',
    indent: Math.min(20, Math.max(0, Math.trunc(Number(indent)) || 0)),
    direction: direction === 'rtl' ? 'rtl' : null,
  };
}

export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
