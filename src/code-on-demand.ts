import { demandStore } from './demand-store.ts';

/** Prism with its languages, and diagrams. Asked for by the first code block. */
export const codePart = demandStore(() => import('./code-part.ts'));

/** Mermaid arrives together with the part that draws with it, not after it. */
export const warmMermaid = () => {
  import('mermaid').catch(() => {});
};
