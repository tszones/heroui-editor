import type { Locale } from '../i18n/config.ts';
import { type DocPage, docPages, docPagesForLocale } from './doc-pages.ts';

export function getDocPage(
  slug: string | undefined,
  locale: Locale = 'en'
): DocPage | undefined {
  return docPagesForLocale(locale).find((page) => page.slug === slug);
}

export function getDocNeighbours(
  slug: string,
  locale: Locale = 'en'
): {
  previous?: DocPage;
  next?: DocPage;
} {
  const pages = locale === 'en' ? docPages : docPagesForLocale(locale);
  const index = pages.findIndex((page) => page.slug === slug);
  if (index === -1) return {};
  return { previous: pages[index - 1], next: pages[index + 1] };
}
