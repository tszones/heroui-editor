import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import type { Plugin } from 'vite';
import { docCatalog } from './doc-catalog.ts';
import { createDocSearchIndex } from './doc-search.ts';

const virtualId = 'virtual:editor-doc-search';
const resolvedId = '\0' + virtualId;

/** Read MDX before its component loader runs; ship only searchable sections. */
export function searchPlugin(): Plugin {
  const files = docCatalog.map(({ slug }) => ({
    key: `../docs/${slug}.mdx`,
    path: fileURLToPath(new URL(`../docs/${slug}.mdx`, import.meta.url)),
  }));
  const watched = new Set(files.map(({ path }) => path));
  return {
    name: 'editor-doc-search',
    resolveId(id) {
      if (id === virtualId) return resolvedId;
    },
    async load(id) {
      if (id !== resolvedId) return;
      const sources = Object.fromEntries(
        await Promise.all(
          files.map(async ({ key, path }) => {
            this.addWatchFile(path);
            return [key, await readFile(path, 'utf8')];
          })
        )
      );
      const sections = Object.fromEntries(
        createDocSearchIndex(docCatalog, sources).map(({ page, sections }) => [
          page.slug,
          sections,
        ])
      );
      return `export default ${JSON.stringify(sections)};`;
    },
    handleHotUpdate({ file, modules, server }) {
      if (!watched.has(file)) return;
      const index = server.moduleGraph.getModuleById(resolvedId);
      if (!index) return;
      server.moduleGraph.invalidateModule(index);
      return [...new Set([...modules, index])];
    },
  };
}
