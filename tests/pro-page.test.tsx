import { expect, mock, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { Router } from 'wouter';
import { SiteHeader } from '../site/components/site-header.tsx';
import { proMessages } from '../site/i18n/messages/pro.ts';
import { SiteI18nProvider } from '../site/i18n/provider.tsx';
import { agentFiles } from '../site/lib/agent-content.ts';
import { offerOnSale, pageOffer } from '../site/lib/offer.ts';

mock.module('../site/components/pro/usage.mdx', () => ({
  default: () => (
    <pre>{"import { DocumentPage } from 'heroui-editor-page';"}</pre>
  ),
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
    for (const { name } of text.compare.rows) expect(html).toContain(name);
    expect(html).not.toMatch(/\{price\}|\{page\}|Blocks Pro/);
  });
}

test('the page is nowhere to be found until its product is on sale', () => {
  expect(offerOnSale).toBeNull();
  for (const locale of ['en', 'zh-CN'] as const)
    expect(render(locale, <SiteHeader />)).not.toMatch(/href="[^"]*\/pro"/);
  for (const [path, content] of agentFiles('https://example.com'))
    expect(`${path} ${content}`).not.toMatch(/(?<!\/)\/pro(?![\w./-])/);
});
