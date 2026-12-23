import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { Router } from 'wouter';
import { DocsSidebar } from '../site/components/docs/sidebar.tsx';
import { SiteFooter } from '../site/components/site-footer.tsx';
import { type Locale, localeBase } from '../site/i18n/config.ts';
import { messages } from '../site/i18n/messages/index.ts';
import { SiteI18nProvider, formatMessage } from '../site/i18n/provider.tsx';

function renderFooter(locale: Locale) {
  return renderToStaticMarkup(
    <SiteI18nProvider locale={locale} path="/">
      <Router ssrPath={localeBase(locale) || '/'} base={localeBase(locale)}>
        <SiteFooter />
      </Router>
    </SiteI18nProvider>
  );
}

test('footer keeps every public link and groups them without new claims', () => {
  const html = renderFooter('en');
  expect(html).toContain('MIT editor code. Apache-2.0 docs adaptations.');
  expect(html).toContain('>Product<');
  expect(html).toContain('>Resources<');
  expect(html).toContain('href="/components"');
  expect(html).toContain('href="/pricing"');
  expect(html).toContain('href="/examples"');
  expect(html).toContain('href="/playground"');
  expect(html).not.toContain('/blocks');
  expect(html).toContain('href="/themes"');
  expect(html).toContain('href="/docs/introduction"');
  expect(html).toContain('href="/docs/ai-tools"');
  expect(html).toContain('href="/llms.txt"');
  expect(html).toContain('href="/licenses/NOTICE.txt"');
  expect(html).toContain('href="/terms"');
  expect(html).toContain('href="/privacy"');
  expect(html).toContain('>Terms of Service<');
  expect(html).toContain('>Privacy Policy<');
  expect(html).toContain('href="https://github.com/tszones/heroui-editor"');
  expect(html).toContain(
    'href="https://heroui.com/docs/react/getting-started/quick-start"'
  );
  expect(html).toContain('target="_blank"');
  expect(html).toContain('rel="noreferrer"');
  expect(html).toContain('aria-label="GitHub, opens in a new tab"');
  expect(html).toContain('aria-label="Footer"');
  expect(html).toContain('aria-hidden="true"');
  expect(html).not.toContain('newsletter');
});

test('footer carries a plain release-notes form for the HeroUI Editor list', () => {
  for (const locale of ['en', 'zh-CN'] as const) {
    const html = renderFooter(locale);
    expect(html).toContain(
      'action="https://lists.tszones.com/subscription/form"'
    );
    expect(html).toContain('method="post"');
    expect(html).toContain('name="email"');
    expect(html).toContain('type="email"');
    expect(html).toContain('required');
    expect(html).toContain('name="l"');
    expect(html).toContain(
      'value="ecc09ee4-5c27-4ec1-b325-ab3271517ce7"'
    );
    expect(html).toContain('name="nonce"');
    expect(html).toContain('tabindex="-1"');
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain(
      `aria-label="${messages[locale].subscribe.emailLabel}"`
    );
    expect(html).toContain(messages[locale].subscribe.heading);
    expect(html).toContain(messages[locale].subscribe.note);
    expect(html).toContain(messages[locale].subscribe.submit);
  }
});

test('Chinese footer uses the same groups and localized routes', () => {
  const html = renderFooter('zh-CN');
  expect(html).toContain('编辑器代码采用 MIT 许可');
  expect(html).toContain('>产品<');
  expect(html).toContain('>资源<');
  expect(html).toContain('href="/zh-CN/templates"');
  expect(html).toContain('>主题<');
  expect(html).not.toContain('/blocks');
  expect(html).toContain('href="/zh-CN/themes"');
  expect(html).toContain('href="/zh-CN/terms"');
  expect(html).toContain('href="/zh-CN/privacy"');
  expect(html).toContain('>服务条款<');
  expect(html).toContain('>隐私政策<');
  expect(html).toContain('aria-label="GitHub，在新标签页打开"');
  expect(html).toContain('href="/llms.txt"');
  expect(html).toContain('href="/licenses/NOTICE.txt"');
  expect(messages.en.footer.groups.product).toBe('Product');
  expect(messages['zh-CN'].footer.groups.product).toBe('产品');
});

test('docs sidebar offers the same release-notes signup in both locales', () => {
  for (const locale of ['en', 'zh-CN'] as const) {
    const html = renderToStaticMarkup(
      <SiteI18nProvider locale={locale} path="/docs/introduction">
        <Router
          ssrPath={`${localeBase(locale)}/docs/introduction`}
          base={localeBase(locale)}
        >
          <DocsSidebar currentSlug="introduction" />
        </Router>
      </SiteI18nProvider>
    );
    expect(html).toContain(
      'href="https://lists.tszones.com/subscription/form"'
    );
    expect(html).toContain(messages[locale].subscribe.docsLink);
    const label = formatMessage(messages[locale].footer.externalLabel, {
      label: messages[locale].subscribe.docsLink,
    });
    expect(html).toContain(`aria-label="${label}"`);
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noreferrer"');
  }
});
