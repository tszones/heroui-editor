import type { Plugin } from 'vite';
import { highlightCode } from './highlight.ts';
import { landingSnippets } from './landing-code.ts';

const virtualId = 'virtual:landing-code';
const resolvedId = '\0' + virtualId;

/** Highlight the landing page code snippets during build; ship no highlighter. */
export function landingCodePlugin(): Plugin {
  return {
    name: 'editor-landing-code',
    resolveId(id) {
      if (id === virtualId) return resolvedId;
    },
    async load(id) {
      if (id !== resolvedId) return;
      const entries = await Promise.all(
        Object.entries(landingSnippets).map(async ([key, snippet]) => [
          key,
          await highlightCode(snippet.code, snippet.lang),
        ])
      );
      return `export default ${JSON.stringify(Object.fromEntries(entries))};`;
    },
  };
}
