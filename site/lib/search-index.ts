import sectionsByLocale from 'virtual:editor-doc-search';
import type { Locale } from '../i18n/config.ts';
import { localizedDocCatalog } from '../i18n/localized-catalog.ts';
import type { DocPage } from './doc-pages.ts';
import { docPages } from './doc-pages.ts';
import type { DocSearchEntry } from './doc-search.ts';
import type { Library } from '../ui/library-context.ts';
import { buildSiteSearchIndex } from './site-search.ts';

type SearchIndex = DocSearchEntry<DocPage>[];

export const docSearchIndex: SearchIndex = docPages.map((page) => ({
  page,
  sections: sectionsByLocale.en[page.slug] ?? [],
}));

export function docSearchIndexFor(locale: Locale): SearchIndex {
  if (locale === 'en') return docSearchIndex;
  const meta = new Map(
    localizedDocCatalog(locale).map((page) => [page.slug, page])
  );
  return docPages.map((page) => ({
    page: { ...page, ...meta.get(page.slug) },
    sections: sectionsByLocale[locale][page.slug] ?? [],
  }));
}

export function siteSearchIndexFor(locale: Locale, library: Library = 'hero') {
  return buildSiteSearchIndex(locale, docSearchIndexFor(locale), library);
}
