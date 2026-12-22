import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { Router } from 'wouter';
import { messages } from '../site/i18n/messages/index.ts';
import { SiteI18nProvider } from '../site/i18n/provider.tsx';
import { PricingPage } from '../site/pages/pricing.tsx';

function render(locale: 'en' | 'zh-CN') {
  return renderToStaticMarkup(
    <SiteI18nProvider locale={locale} path="/pricing">
      <Router base={locale === 'en' ? '' : '/zh-CN'} ssrPath="/pricing">
        <PricingPage />
      </Router>
    </SiteI18nProvider>
  );
}

for (const [locale, prefix, free] of [
  ['en', '', 'Free and open source'],
  ['zh-CN', '/zh-CN', '免费，开源'],
] as const) {
  test(`${locale}: pricing says the editor is free and what it includes`, () => {
    const html = render(locale);
    expect(html).toContain(free);
    expect(html).toContain('MIT');
    expect(html).toContain('bun add heroui-editor');
    expect(html).toContain(`href="${prefix}/docs/quick-start"`);
    expect(html).toContain('href="mailto:support@tszones.com"');
    for (const { title, href } of messages[locale].pricing.included) {
      expect(html).toContain(title);
      expect(html).toContain(`href="${prefix}${href}"`);
    }
  });

  test(`${locale}: pricing sells nothing`, () => {
    expect(render(locale)).not.toMatch(
      /[$¥]\s?\d|\bPro\b|Buy|购买|买断|[Pp]lanned|计划中|coming soon|即将/
    );
  });
}
