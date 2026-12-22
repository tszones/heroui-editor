import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { Router } from 'wouter';
import { SiteFooter } from '../site/components/site-footer.tsx';
import { localeBase, locales, localizePath } from '../site/i18n/config.ts';
import { messages } from '../site/i18n/messages/index.ts';
import { legalMessages } from '../site/i18n/messages/legal.ts';
import { SiteI18nProvider } from '../site/i18n/provider.tsx';
import { agentFiles } from '../site/lib/agent-content.ts';
import { assertMessageParity } from '../site/lib/i18n-check.ts';
import { pageMarkdown } from '../site/lib/markdown-routes.ts';
import { offerOnSale, pageOffer } from '../site/lib/offer.ts';
import { PrivacyPage, TermsPage } from '../site/pages/legal.tsx';

const policyPoints = {
  en: {
    terms: [
      '12 months',
      'one developer seat',
      '14 days',
      'Stripe',
      'heroui-editor-pro',
      'MIT',
      'non-exclusive',
      'non-transferable',
      'perpetually',
      'LICENSE-PRO.md',
    ],
    privacy: [
      'do not store card numbers',
      'does not send us your document text',
      'SHA-256',
      'plaintext is returned once',
      'correction of or deletion',
      'session cookies',
      'localStorage',
      'umami.tszones.com',
      'not deleted automatically',
      'nothing you write or copy',
      'hosted image uploads',
      'email-template export',
    ],
  },
  'zh-CN': {
    terms: [
      '12 个月',
      '一个开发者席位',
      '14 天',
      'Stripe',
      'heroui-editor-pro',
      'MIT',
      '非独占',
      '不可转让',
      '永久使用',
      'LICENSE-PRO.md',
    ],
    privacy: [
      '不存储卡号',
      '不会向我们发送文档正文',
      'SHA-256',
      '明文只在创建时返回一次',
      '访问、更正或删除',
      'session cookie',
      'localStorage',
      'umami.tszones.com',
      '目前不会自动删除',
      '没有你写的或复制的内容',
      '托管图片上传',
      '邮件模板导出',
    ],
  },
};

/** What the terms cover: the product on sale and the retired one. */
function soldNames(locale: (typeof locales)[number]) {
  if (!offerOnSale) return 'Blocks Pro';
  return legalMessages[locale].products
    .replace('{product}', offerOnSale.name)
    .replace('{retired}', 'Blocks Pro');
}

for (const locale of locales) {
  for (const [route, Page] of [
    ['/terms', TermsPage],
    ['/privacy', PrivacyPage],
  ] as const) {
    test(`${locale}${route} renders the complete policy with accessible links`, () => {
      const kind = route === '/terms' ? 'terms' : 'privacy';
      const copy = legalMessages[locale][kind];
      const html = renderToStaticMarkup(
        <SiteI18nProvider locale={locale} path={route}>
          <Router
            base={localeBase(locale)}
            ssrPath={localizePath(locale, route)}
          >
            <Page />
            <SiteFooter />
          </Router>
        </SiteI18nProvider>
      );
      expect(html).toContain(copy.title);
      expect(html).toContain(legalMessages[locale].updated);
      expect(html).toContain('<time dateTime="2026-12-23">');
      expect(html).toContain('href="mailto:support@tszones.com"');
      expect(html).toContain(`href="${localizePath(locale, '/terms')}"`);
      expect(html).toContain(`href="${localizePath(locale, '/privacy')}"`);
      expect(html).toContain(messages[locale].footer.terms);
      expect(html).toContain(messages[locale].footer.privacy);
      for (const section of copy.sections) {
        expect(html).toContain(`aria-labelledby="legal-${section.id}"`);
        expect(html).toContain(section.title);
      }
      const plain = html.replace(/<[^>]+>/g, '');
      for (const paragraph of copy.sections.flatMap(
        (section) => section.paragraphs
      ))
        expect(plain).toContain(
          paragraph.replaceAll('{product}', soldNames(locale))
        );
      expect(plain).not.toMatch(
        /\$59|first 20|首批 20|2027-03-31|within 24 hours|24 小时/
      );
      for (const phrase of policyPoints[locale][kind])
        expect(plain).toContain(phrase);
      if (kind === 'terms')
        expect(html).toContain(`href="${localizePath(locale, '/purchases')}"`);
      else {
        expect(html).toMatch(
          /id="legal-rights"[\s\S]*?href="mailto:support@tszones.com"/
        );
        const choice = plain.indexOf(legalMessages[locale].countVisits);
        expect(html).toContain('role="switch"');
        expect(choice).toBeGreaterThan(plain.indexOf('umami.tszones.com'));
      }
    });
  }
}

test('the terms name the product on sale beside the retired one', () => {
  for (const [locale, names] of [
    ['en', 'HeroUI Editor Pro and Blocks Pro'],
    ['zh-CN', 'HeroUI Editor Pro 和 Blocks Pro'],
  ] as const) {
    const html = renderToStaticMarkup(
      <SiteI18nProvider locale={locale} path="/terms">
        <Router base={localeBase(locale)} ssrPath="/terms">
          <TermsPage onSale={pageOffer} />
        </Router>
      </SiteI18nProvider>
    );
    expect(html).toContain(names);
    expect(html).not.toContain('{product}');
  }
});

test('legal messages have complete translations', () => {
  expect(assertMessageParity).not.toThrow();
  for (const kind of ['terms', 'privacy'] as const)
    expect(legalMessages.en[kind].sections.map(({ id }) => id)).toEqual(
      legalMessages['zh-CN'][kind].sections.map(({ id }) => id)
    );
});

test('both legal routes have localized HTML fallbacks and sitemap alternates', () => {
  const origin = 'https://editor.example';
  const files = agentFiles(origin);
  for (const locale of locales) {
    for (const route of ['/terms', '/privacy']) {
      const path = localizePath(locale, route);
      expect(files.get('/_redirects')).toContain(`${path}/ ${path} 301\n`);
      expect(files.get('/sitemap.xml')).toContain(
        `<loc>${origin}${path}</loc>`
      );
      expect(files.get('/sitemap.xml')).toContain(
        `hreflang="${locale}" href="${origin}${path}"`
      );
      expect(pageMarkdown(path)).toBeUndefined();
      expect(files.get('/_headers')).not.toContain(`${path}\n  Link:`);
    }
  }
});
