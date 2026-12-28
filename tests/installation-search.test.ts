import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { localizedDocCatalog } from '../site/i18n/localized-catalog.ts';
import { docFile } from '../site/lib/doc-file.ts';
import { createDocSearchIndex, searchDocs } from '../site/lib/doc-search.ts';
import { buildSiteSearchIndex } from '../site/lib/site-search.ts';

function sources(locale: 'en' | 'zh-CN') {
  return Object.fromEntries(
    localizedDocCatalog(locale).map(
      ({ slug }) => [
        `../docs/${slug}.mdx`,
        readFileSync(
          new URL(`../${docFile(locale, slug)}`, import.meta.url),
          'utf8'
        ),
      ]
    )
  );
}

test('installation search matches the selected guide without modifying the shared index', () => {
  for (const locale of ['en', 'zh-CN'] as const) {
    const zh = locale === 'zh-CN';
    const docs = createDocSearchIndex(localizedDocCatalog(locale), sources(locale));
    const hero = buildSiteSearchIndex(locale, docs);
    const starter = buildSiteSearchIndex(locale, docs, 'shadcn');
    const result = (index: typeof hero, query: string) =>
      searchDocs(index, query).find(({ slug }) => slug === 'installation');
    for (const query of ['', zh ? '安装' : 'installation', 'React 19']) {
      expect(result(hero, query)?.description).toContain('HeroUI v3');
      expect(result(hero, query)?.description).toContain('Tailwind CSS v4');
      expect(result(starter, query)?.description).toMatch(/shadcn\/ui.*React 19.*Vite/);
    }
    for (const query of ['Tailwind CSS v4', 'HeroUI v3', 'create-next-app', '@heroui/styles']) {
      expect(result(starter, query)).toBeUndefined();
    }
    for (const query of ['shadcn/ui', 'Bun 1.5', 'src/button.tsx', 'Radix Slot']) {
      expect(result(starter, query)).toBeDefined();
      expect(result(hero, query)).toBeUndefined();
    }
    for (const [query, id] of [
      [zh ? '把编辑器加进应用' : 'Add the editor', 'add-the-editor'],
      [zh ? '排查安装问题' : 'Fix setup', 'fix-setup'],
    ]) {
      for (const index of [starter, hero]) {
        expect(result(index, query)?.href).toBe('/docs/installation#' + id);
      }
    }
    expect(result(starter, 'bun run build')?.href).toBe('/docs/installation#fix-setup');
    expect(searchDocs(starter, zh ? '入门' : 'getting started')[0].href).toBe('/docs/installation#add-the-editor');
    expect(searchDocs(starter, 'shadcn/ui')[0].href).toBe('/docs/installation');
    expect(buildSiteSearchIndex(locale, docs, 'hero')).toEqual(hero);
    const paid = (index: typeof hero) => index.filter(({ page }) => page.slug.startsWith('pro-'));
    expect(paid(starter)).toEqual(paid(hero));
  }
});
