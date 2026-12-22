import type { Locale } from '../i18n/config.ts';
import { proPages } from './doc-catalog-pro.ts';

const manual = new Set<string>(proPages.map(({ slug }) => slug));

/** The MDX file of a guide, seen from the package folder. */
export function docFile(locale: Locale, slug: string): string {
  const language = locale === 'en' ? '' : `${locale}/`;
  return `site/docs/${language}${manual.has(slug) ? 'pro/' : ''}${slug}.mdx`;
}
