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
  /** Pass this to `initialState`, or save it. */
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
