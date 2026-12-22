import { demandStore } from './demand-store.ts';

export const documentParts = demandStore(() => import('./document-parts.tsx'));

/** Asks ahead, so the first code block somebody types is complete at once. */
export const warmDocumentParts = documentParts.warm;

/** For tests that look at a block, copy or paste right after creating it. */
export const loadDocumentParts = documentParts.start;

/** The parts, or null while they are on the way. */
export function readDocumentParts() {
  const state = documentParts.read();
  return 'module' in state ? state.module : null;
}
