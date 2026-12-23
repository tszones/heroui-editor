import type { SerializedEditorState } from 'lexical';
import type { MigrationContext } from '../migrate/types.ts';
import type { Comments } from './comments.ts';
import type { Notations } from './footnotes.ts';
import type { Pictures } from './images.ts';
import type { Numbering } from './numbering.ts';
import type { Relations } from './package.ts';
import type { DocxNote, DocxReport } from './report.ts';
import type { Styles } from './styles.ts';

export interface DocxOptions {
  /**
   * What tracked changes become. `accept`, the default, reads the document as
   * if every change was accepted. `suggest` keeps them as suggestions a reader
   * can accept or reject.
   */
  changes?: 'accept' | 'suggest';
  /**
   * Stores a picture and returns its address, the same function the editor
   * takes. Without it, pictures are saved inside the document.
   */
  uploadImage?: (file: File, signal: AbortSignal) => Promise<string>;
  /** Rewrites the address of a link. Return nothing to keep it. */
  resolveUrl?: (url: string, kind: 'link') => string | null | undefined;
  /** Most bytes the file may take when unpacked. 256 MB by default. */
  maxSize?: number;
  /** Stops reading. */
  signal?: AbortSignal;
}

export interface DocxResult {
  /** Pass this to `defaultValue`, or save it. */
  state: SerializedEditorState;
  /** Everything that was removed or changed. Empty when nothing was. */
  notes: DocxNote[];
}

/** What the readers of text, lists and tables share for one document. */
export interface DocxContext extends MigrationContext {
  report: DocxReport;
  suggest: boolean;
  styles: Styles;
  numbering: Numbering;
  comments: Comments;
  notations: Notations;
  pictures: Pictures;
  /** Of the part that is being read: ids are only unique within a part. */
  relations: Relations;
  /** The size most of the text has, in half points. */
  bodySize: number;
  /** Whether most of the text is in a font like this. */
  bodyIsMonospaced: boolean;
  /** Room for text on the page, in px. */
  textWidth: number;
  /** Empty cells that were added to tables, in the whole document. */
  missing: { cells: number };
}
