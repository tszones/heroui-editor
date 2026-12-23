import { useLocation } from 'wouter';

import { localizePath } from '../i18n/config.ts';
import { useI18n } from '../i18n/provider.tsx';
import { pageMarkdown } from '../lib/markdown-routes.ts';

/**
 * The page's Markdown alternate, for crawlers and agents. The router inside
 * `App` trims the locale prefix from `useLocation()`, so put it back before
 * asking which Markdown file belongs to the current address.
 */
export function MarkdownAlternate() {
  const { locale } = useI18n();
  const [location] = useLocation();
  const markdown = pageMarkdown(localizePath(locale, location));
  if (!markdown) return null;
  return <link rel="alternate" type="text/markdown" href={markdown} />;
}
