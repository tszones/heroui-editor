import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { Router } from 'wouter';
import { locales, localizePath } from '../site/i18n/config.ts';
import { SiteI18nProvider } from '../site/i18n/provider.tsx';
import { componentsMarkdown } from '../site/lib/agent-components.ts';
import { missingContent } from '../site/lib/page-content-check.ts';
import { PUBLIC_SITE_ORIGIN } from '../site/lib/site-origin.ts';
import { ComponentsPage } from '../site/pages/components.tsx';

// The site build checks this too, but takes minutes to get there.
test.each([
  ...locales,
])('the components page has every word of its .md: %s', (locale) => {
  const html = renderToStaticMarkup(
    <SiteI18nProvider locale={locale} path="/components">
      <Router base={localizePath(locale, '')} ssrPath="/components">
        <ComponentsPage />
      </Router>
    </SiteI18nProvider>
  );
  const markdown = componentsMarkdown(locale, PUBLIC_SITE_ORIGIN);
  expect(missingContent(markdown, html)).toEqual([]);
});
