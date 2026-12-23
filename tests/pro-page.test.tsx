import { expect, mock, test } from 'bun:test';
import { existsSync, readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { Router } from 'wouter';
import { SiteHeader } from '../site/components/site-header.tsx';
import { proMessages } from '../site/i18n/messages/pro.ts';
import { SiteI18nProvider } from '../site/i18n/provider.tsx';
import { agentFiles } from '../site/lib/agent-content.ts';
import { offerOnSale, pageOffer } from '../site/lib/offer.ts';
import { sitemap } from '../site/lib/site-sitemap.ts';

mock.module('../site/components/pro/usage.mdx', () => ({
  default: () => (
    <pre>{"import { DocumentPage } from 'heroui-editor-page';"}</pre>
  ),
}));
mock.module('../site/components/pro/storage.mdx', () => ({
  default: () => <pre>serverDocuments('/api/documents')</pre>,
}));
const { ProPage } = await import('../site/pages/pro.tsx');

function render(locale: 'en' | 'zh-CN', page: React.ReactNode) {
  return renderToStaticMarkup(
    <SiteI18nProvider locale={locale} path="/pro">
      <Router base={locale === 'en' ? '' : '/zh-CN'} ssrPath="/pro">
        {page}
      </Router>
    </SiteI18nProvider>
  );
}

for (const locale of ['en', 'zh-CN'] as const) {
  test(`${locale}: the product page names its price, trial and limits`, () => {
    const html = render(locale, <ProPage offer={pageOffer} />);
    const text = proMessages[locale];
    expect(html.match(/<h1/g)).toHaveLength(1);
    expect(html).toContain('$29');
    expect(html).toContain(`href="${locale === 'en' ? '' : '/zh-CN'}/try"`);
    for (const { title } of text.tour.steps) expect(html).toContain(title);
    for (const { question } of text.faq.items) expect(html).toContain(question);
    for (const { items } of [text.transfer.comes, text.transfer.stays])
      for (const item of items) expect(html).toContain(item);
    for (const { name } of text.compare.rows) expect(html).toContain(name);
    expect(html).not.toMatch(/\{price\}|\{page\}|Blocks Pro/);
  });
}

for (const locale of ['en', 'zh-CN'] as const) {
  test(`${locale}: the film shows its picture first and waits for somebody to reach it`, () => {
    const html = render(locale, <ProPage offer={pageOffer} />);
    const { transfer } = proMessages[locale];
    expect(html).toMatch(/<video[^>]*src="\/pro\/film\/film\.mp4"/);
    expect(html).toMatch(/<video[^>]*poster="\/pro\/film\/poster\.webp"/);
    expect(html).toContain(`aria-label="${transfer.film}"`);
    expect(html).toMatch(/<video[^>]*preload="none"/);
    expect(html).toMatch(/<video[^>]*muted=""/);
    expect(html).toMatch(/<video[^>]*playsinline=""/i);
    expect(html).not.toMatch(/<video[^>]*autoplay/);
  });
}

test('every still the product page shows exists in both languages and modes', () => {
  for (const locale of ['en', 'zh-CN'] as const) {
    const language = locale === 'en' ? 'en' : 'zh';
    const names = [
      'hero',
      ...proMessages[locale].tour.steps.map(({ id }) => id),
    ];
    for (const name of names) {
      const files =
        name === 'phone'
          ? ['light', 'dark'].map((mode) => `${name}-${language}-${mode}.webp`)
          : ['light', 'dark'].flatMap((mode) => [
              `${name}-${language}-${mode}.webp`,
              `${name}-${language}-${mode}-phone.webp`,
            ]);
      for (const file of files)
        expect(
          existsSync(new URL(`../site/public/pro/${file}`, import.meta.url))
        ).toBe(true);
    }
  }
});

test('the film of the product page and its poster are under 600 KB', () => {
  const film = readFileSync(
    new URL('../site/public/pro/film/film.mp4', import.meta.url)
  );
  const poster = readFileSync(
    new URL('../site/public/pro/film/poster.webp', import.meta.url)
  );
  expect(film.length).toBeLessThanOrEqual(600_000);
  expect(poster.length).toBeLessThanOrEqual(100_000);
});

test('the page can be found exactly while its product is on sale', () => {
  const onSale = offerOnSale !== null;
  for (const locale of ['en', 'zh-CN'] as const)
    expect(/href="[^"]*\/pro"/.test(render(locale, <SiteHeader />))).toBe(
      onSale
    );
  const map = sitemap('https://example.com');
  for (const path of ['/pro', '/zh-CN/pro'])
    expect(map.includes(`<loc>https://example.com${path}</loc>`)).toBe(onSale);
  for (const path of ['/try', '/zh-CN/try'])
    expect(map.includes(`<loc>https://example.com${path}</loc>`)).toBe(false);
  if (onSale) return;
  for (const [path, content] of agentFiles('https://example.com'))
    expect(`${path} ${content}`).not.toMatch(/(?<!\/)\/pro(?![\w./-])/);
});

test('the pricing picture loads its phone crop on narrow screens', async () => {
  const { ProOffer } = await import('../site/components/pro-offer.tsx');
  for (const locale of ['en', 'zh-CN'] as const) {
    const language = locale === 'en' ? 'en' : 'zh';
    const html = render(
      locale,
      <SiteI18nProvider locale={locale} path="/pricing">
        <ProOffer offer={pageOffer} />
      </SiteI18nProvider>
    );
    for (const mode of ['light', 'dark'] as const) {
      expect(html).toContain(
        `<source media="(width &lt; 40rem)" srcSet="/pro/page-${language}-${mode}-phone.webp"/>`
      );
      expect(html).toContain(`src="/pro/page-${language}-${mode}.webp"`);
    }
    const phone = readFileSync(
      new URL(
        `../site/public/pro/page-${language}-light-phone.webp`,
        import.meta.url
      )
    );
    const wide = readFileSync(
      new URL(`../site/public/pro/page-${language}-light.webp`, import.meta.url)
    );
    expect(phone.length).toBeLessThan(wide.length / 2);
  }
});
