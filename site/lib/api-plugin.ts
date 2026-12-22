import type { Plugin } from 'vite';
import { locales } from '../i18n/config.ts';
import { exampleFile } from './api-examples.ts';
import { apiPages } from './api-pages.ts';
import { apiModelFile, apiPageIn, apiReference } from './api-reference.ts';

/** Writes the API of a topic where a guide says `<ApiReference page="…" />`. */
export function apiPlugin(): Plugin {
  return {
    name: 'editor-api-reference',
    enforce: 'pre',
    transform(source, id) {
      if (!id.endsWith('.mdx') || !source.includes('<ApiReference ')) return;
      const locale =
        locales.find((name) => id.includes(`/docs/${name}/`)) ?? 'en';
      const code = source
        .split('\n')
        .map((line) => {
          const page = apiPageIn(line);
          if (!page) return line;
          this.addWatchFile(apiModelFile);
          for (const file of apiPages[page])
            this.addWatchFile(exampleFile(file));
          return apiReference(page, locale);
        })
        .join('\n');
      return { code, map: null };
    },
  };
}
