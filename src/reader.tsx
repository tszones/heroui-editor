import { elementsToHtml } from './reader-html.ts';
import { renderReader } from './reader-render.tsx';
import type { DocumentReaderProps, ReaderOptions } from './reader-types.ts';

export {
  type EmailOptions,
  type EmailQuote,
  renderEmailHtml,
} from './email-html.ts';
export { renderEmailText } from './email-text.ts';
export type { PendingExportMode } from './export-projection.ts';
export { headingAnchors } from './heading-anchors.ts';
export { loadReaderFeatures } from './reader-features.ts';
export type { ReaderInput, ReaderNode } from './reader-json.ts';
export {
  type DocumentOutlineEntry,
  documentOutline,
} from './reader-outline.ts';
export {
  type DocumentReadingStats,
  documentExcerpt,
  documentStats,
  type ExcerptOptions,
} from './reader-summary.ts';
export type {
  CodeToken,
  DocumentReaderProps,
  ReaderBlockProps,
  ReaderDiagramProps,
  ReaderFeatures,
  ReaderLightboxProps,
  ReaderMessages,
  ReaderOptions,
} from './reader-types.ts';

/**
 * Shows a saved document without the editor. Renders on a server, in a React
 * server component, or in the browser, and never throws on damaged input.
 */
export function DocumentReader({ document, ...options }: DocumentReaderProps) {
  return renderReader(document, options, true);
}

/** The same output as an HTML string, for feeds and static files. */
export function renderDocumentHtml(
  document: unknown,
  options: ReaderOptions = {}
): string {
  return elementsToHtml(renderReader(document, options, false));
}
