/**
 * Reads Word documents. This entry has no React and no CSS, and nothing else
 * in the editor loads it.
 */
export type { DocxOptions, DocxResult } from './docx/context.ts';
export { DocxError, type DocxErrorCode } from './docx/errors.ts';
export { type DocxInput, fromDocx } from './docx/from-docx.ts';
export type { DocxFeature, DocxNote } from './docx/report.ts';
