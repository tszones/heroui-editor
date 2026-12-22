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

const pagesByLocale: Record<Locale, DocPage[]> = {
  en: [],
  'zh-CN': [],
};

function buildPages(locale: Locale): DocPage[] {
  return localizedDocCatalog(locale).map((page) => ({
    ...page,
    icon: docIcons[page.slug],
  }));
}

pagesByLocale.en = buildPages('en');
pagesByLocale['zh-CN'] = buildPages('zh-CN');

export const docPages: DocPage[] = pagesByLocale.en;

export function docPagesForLocale(locale: Locale): DocPage[] {
  return pagesByLocale[locale];
}
