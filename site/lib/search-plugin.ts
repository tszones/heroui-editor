import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import type { Plugin } from 'vite';
import { type Locale, locales } from '../i18n/config.ts';
import { loadLocale } from '../i18n/locale-data.ts';
import { localizedDocCatalog } from '../i18n/localized-catalog.ts';
import { apiHeadings, apiPageIn } from './api-reference.ts';
import { docCatalog } from './doc-catalog.ts';
import { docFile } from './doc-file.ts';
import { createDocSearchIndex } from './doc-search.ts';
import { withManualText } from './pro-manual.ts';

const virtualId = 'virtual:editor-doc-search';
const resolvedId = '\0' + virtualId;

function sourcePath(locale: Locale, slug: string) {
  return fileURLToPath(
    new URL(`../../${docFile(locale, slug)}`, import.meta.url)
  );
}

/** The reference is written during the build; its names are what one looks for. */
function withApiNames(source: string): string {
  return source
    .split('\n')
    .map((line) => {
      const page = apiPageIn(line);
      return page ? apiHeadings(page) : line;
    })
    .join('\n');
}

/** Read MDX before its component loader runs; ship only searchable sections. */
export function searchPlugin(): Plugin {
  const files = locales.flatMap((locale) =>
    docCatalog.map(({ slug }) => ({
      locale,
      key: `../docs/${slug}.mdx`,
      path: sourcePath(locale, slug),
    }))
  );
  const watched = new Set(files.map(({ path }) => path));
  return {
    name: 'editor-doc-search',
    resolveId(id) {
      if (id === virtualId) return resolvedId;
    },
    async load(id) {
      if (id !== resolvedId) return;
      const sections: Record<
        string,
        Record<string, import('./doc-search.ts').Section[]>
      > = {};
      for (const locale of locales) {
        await loadLocale(locale);
        const localeFiles = files.filter((file) => file.locale === locale);
        const sources = Object.fromEntries(
          await Promise.all(
            localeFiles.map(async ({ key, path }) => {
              this.addWatchFile(path);
              const source = await readFile(path, 'utf8');
              return [key, withApiNames(withManualText(source, locale))];
            })
          )
        );
        sections[locale] = Object.fromEntries(
          createDocSearchIndex(localizedDocCatalog(locale), sources).map(
            ({ page, sections: pageSections }) => [page.slug, pageSections]
          )
        );
      }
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
