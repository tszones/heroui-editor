import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { Router } from 'wouter';
import { messages } from '../site/i18n/messages/index.ts';
import { SiteI18nProvider } from '../site/i18n/provider.tsx';
import { type Offer, pageOffer } from '../site/lib/offer.ts';
import { PricingPage } from '../site/pages/pricing.tsx';

function render(locale: 'en' | 'zh-CN', offer: Offer | null) {
  return renderToStaticMarkup(
    <SiteI18nProvider locale={locale} path="/pricing">
      <Router base={locale === 'en' ? '' : '/zh-CN'} ssrPath="/pricing">
        <PricingPage offer={offer} />
      </Router>
    </SiteI18nProvider>
  );
}

for (const [locale, prefix, free] of [
  ['en', '', 'Free and open source'],
  ['zh-CN', '/zh-CN', '免费，开源'],
] as const) {
  test(`${locale}: pricing says the editor is free and what it includes`, () => {
    const html = render(locale, null);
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

  test(`${locale}: an offer on sale shows its price, the trial and what is in it`, () => {
    const html = render(locale, pageOffer);
    expect(html).toContain('HeroUI Editor Pro');
    expect(html).toMatch(/>\$29</);
    expect(html).toContain('npm install heroui-editor');
    expect(html).toContain(`href="${prefix}/try"`);
    expect(html).not.toContain('Blocks Pro');
    expect(html.match(/<h1/g)).toHaveLength(1);
    expect(html).toContain('bun add heroui-editor');
    for (const item of messages[locale].pricing.pro.included)
      expect(html).toContain(item);
  });

  test(`${locale}: an offer on sale names the free core and Pro in its head`, () => {
    const html = render(locale, pageOffer);
    const { pageTitle, metaDescription } = messages[locale].pricing.pro;
    expect(html).toContain(`<title>${pageTitle}</title>`);
    expect(html).toContain(`content="${metaDescription}"`);
    expect(metaDescription).toContain('MIT');
    expect(metaDescription).toContain('$29');
  });

  test(`${locale}: without an offer pricing sells nothing`, () => {
    expect(render(locale, null)).not.toMatch(
      /[$¥]\s?\d|\bPro\b|Buy|购买|买断|[Pp]lanned|计划中|coming soon|即将/
    );
  });
}
