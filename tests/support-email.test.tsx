import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { Router } from 'wouter';
import { FaqSection } from '../site/components/landing-faq.tsx';
import { type Locale, localeBase } from '../site/i18n/config.ts';
import { messages } from '../site/i18n/messages/index.ts';
import { SiteI18nProvider } from '../site/i18n/provider.tsx';

function renderFaq(locale: Locale) {
  const base = localeBase(locale);
  return renderToStaticMarkup(
    <SiteI18nProvider locale={locale} path="/">
      <Router base={base} ssrPath={base || '/'}>
        <FaqSection />
      </Router>
    </SiteI18nProvider>
  );
}

test('FAQ lists the support channel last with a mailto link in English', () => {
  const html = renderFaq('en');
  const last = messages.en.faq.items.at(-1);
  expect(last?.question).toBe('How do I contact support?');
  expect(html).toContain('How do I contact support?');
  expect(html).toContain('href="mailto:support@tszones.com"');
  expect(html).toContain('>support@tszones.com</a>');
  expect(html).toContain(
    'Email <a href="mailto:support@tszones.com" class="text-(--accent-text) underline underline-offset-4">support@tszones.com</a> for purchase, license or integration questions.'
  );
});

test('FAQ lists the support channel last with a mailto link in Chinese', () => {
  const html = renderFaq('zh-CN');
  const last = messages['zh-CN'].faq.items.at(-1);
  expect(last?.question).toBe('如何联系支持？');
  expect(html).toContain('如何联系支持？');
  expect(html).toContain('href="mailto:support@tszones.com"');
  expect(html).toContain('>support@tszones.com</a>');
  expect(html).toContain(
    '购买、许可或接入问题请联系 <a href="mailto:support@tszones.com" class="text-(--accent-text) underline underline-offset-4">support@tszones.com</a>。'
  );
});
