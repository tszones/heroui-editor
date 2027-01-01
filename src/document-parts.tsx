import { provideBlockHtml } from './block-html-rules.ts';

/**
 * What a document needs once it shows certain blocks or somebody selects text,
 * also when it is read-only: the parts of code blocks and callouts, formulas
 * and votes, marks in the text, and the clipboard formats of other applications.
 * One file, because every further one splits the first download into more
 * pieces. Load it through `document-parts-store.ts`, never directly.
 */
export { AnnotationView } from './annotation-view.tsx';
export { CalloutHead } from './callout-controls.tsx';
export { ChecklistCheckboxLayer } from './checklist-checkboxes.tsx';
export { CodeFoldBar, CodeHeader } from './code-header.tsx';
export { CodeLanguageMenu } from './code-language-menu.tsx';
export { portableHtml } from './copy-html.ts';
export { $selectionText, nodesMarkdown } from './copy-text.ts';
export { $copyWholeBlock } from './copy-whole.ts';
export { $readMarkdown, stateMarkdown } from './document-io.ts';
export { EquationView } from './equation-view.tsx';
export { $importHtml } from './paste-html.ts';
export { $renderTableFigures, totalsOf } from './table-figures.ts';
export { TableHeaderPin } from './use-pinned-table-header.tsx';
export { watchWritingHighlights } from './writing-highlights.ts';

// Also for HTML that Lexical reads by itself, as in an app's own importer.
provideBlockHtml();
