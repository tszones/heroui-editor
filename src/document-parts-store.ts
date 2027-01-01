import { demandStore } from './demand-store.ts';
import { retryImport } from './retry-import.ts';

export const documentParts = demandStore(() => import('./document-parts.tsx'));

// A failed native import can stay rejected for the lifetime of the page.
// Tables can still draw their numbers without the rest of the document tools.
export const tableFigures = demandStore(
  retryImport('table-figures', () => import('./table-figures.ts'))
);

export function readTableFigures() {
  const state = tableFigures.read();
  return 'module' in state ? state.module : readDocumentParts();
}

/** Asks ahead, so the first code block somebody types is complete at once. */
export const warmDocumentParts = documentParts.warm;

/** For tests that look at a block, copy or paste right after creating it. */
export const loadDocumentParts = documentParts.start;

/** The parts, or null while they are on the way. */
export function readDocumentParts() {
  const state = documentParts.read();
  return 'module' in state ? state.module : null;
}
