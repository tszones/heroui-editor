import type { MDXContent } from 'mdx/types';
import { type LazyExoticComponent, lazy } from 'react';
import type { Locale } from '../i18n/config.ts';
import type { DocSlug } from './doc-icons.ts';
import { loadPart } from './stale-build.ts';

type DocModule = { default: MDXContent };

/** Each guide is its own chunk, so a page only downloads what it shows. */
const guides: Record<Locale, Record<string, () => Promise<DocModule>>> = {
  en: import.meta.glob<DocModule>('../docs/*.mdx'),
  'zh-CN': import.meta.glob<DocModule>('../docs/zh-CN/*.mdx'),
};

const loaded = new Map<string, LazyExoticComponent<MDXContent>>();

export function docContent(locale: Locale, slug: DocSlug) {
  const directory = locale === 'en' ? '../docs/' : `../docs/${locale}/`;
  const path = `${directory}${slug}.mdx`;
  let content = loaded.get(path);
  if (!content) {
    const load = guides[locale][path];
    if (!load) throw new Error(`Missing guide: ${path}`);
    content = lazy(() => loadPart(load));
    loaded.set(path, content);
  }
  return content;
}
