import type { Locale } from '../i18n/config.ts';
import { localizedDocCatalog } from '../i18n/localized-catalog.ts';
import type { DocGroup } from './doc-catalog.ts';
import { type DocSlug, docIcons } from './doc-icons.ts';

export { type DocGroup, docGroups } from './doc-catalog.ts';

export type DocPage = {
  slug: DocSlug;
  group: DocGroup;
  title: string;
  description: string;
  icon: (typeof docIcons)[DocSlug];
};

const pagesByLocale = new Map<Locale, DocPage[]>();

function pagesFor(locale: Locale): DocPage[] {
  const ready = pagesByLocale.get(locale);
  if (ready) return ready;
  const pages = localizedDocCatalog(locale).map((page) => ({
    ...page,
    icon: docIcons[page.slug],
  }));
  pagesByLocale.set(locale, pages);
  return pages;
}

export const docPages: DocPage[] = pagesFor('en');

/** Builds a locale's page list when that locale's copy has been loaded. */
export function docPagesForLocale(locale: Locale): DocPage[] {
  return locale === 'en' ? docPages : pagesFor(locale);
}
