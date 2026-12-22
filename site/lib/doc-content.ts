import type { MDXContent } from 'mdx/types';
import { type LazyExoticComponent, lazy } from 'react';
import type { Locale } from '../i18n/config.ts';
import { docFile } from './doc-file.ts';
import type { DocSlug } from './doc-icons.ts';
import { offerOnSale } from './offer.ts';
import { loadPart } from './stale-build.ts';

type DocModule = { default: MDXContent };

/** Each guide is its own chunk, so a page only downloads what it shows. */
const guides: Record<Locale, Record<string, () => Promise<DocModule>>> = {
  en: import.meta.glob<DocModule>('../docs/*.mdx'),
  'zh-CN': import.meta.glob<DocModule>('../docs/zh-CN/*.mdx'),
};

/** The manual of the paid editor is not even built before the sale. */
const manual: typeof guides = offerOnSale
  ? {
      en: import.meta.glob<DocModule>('../docs/pro/*.mdx'),
      'zh-CN': import.meta.glob<DocModule>('../docs/zh-CN/pro/*.mdx'),
    }
  : { en: {}, 'zh-CN': {} };

const loaded = new Map<string, LazyExoticComponent<MDXContent>>();

export function docContent(locale: Locale, slug: DocSlug) {
  const path = docFile(locale, slug).replace('site/', '../');
  let content = loaded.get(path);
  if (!content) {
    const load = guides[locale][path] ?? manual[locale][path];
    if (!load) throw new Error(`Missing guide: ${path}`);
    content = lazy(() => loadPart(load));
    loaded.set(path, content);
  }
  return content;
}
