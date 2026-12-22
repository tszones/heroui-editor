/** The rest of the public API for whole documents; `document-exports.ts` has the functions that load on demand. */
export type { ExportOptions, MarkdownExportOptions } from './document-io.ts';
export {
  $getListNumbering,
  $setListNumbering,
  type ListNumbering,
  type ListNumberingChange,
  type ListNumberingInfo,
  openListNumbering,
  setListNumbering,
} from './list-numbering.ts';
