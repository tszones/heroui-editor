import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { Router } from 'wouter';
import { SiteFooter } from '../site/components/site-footer.tsx';
import { type Locale, localeBase } from '../site/i18n/config.ts';
import { messages } from '../site/i18n/messages/index.ts';
import { SiteI18nProvider } from '../site/i18n/provider.tsx';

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
  expect(html).toContain('href="/examples"');
  expect(html).toContain('href="/playground"');
  expect(html).toContain('href="/blocks"');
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

test('Chinese footer uses the same groups and localized routes', () => {
  const html = renderFooter('zh-CN');
  expect(html).toContain('编辑器代码采用 MIT 许可');
  expect(html).toContain('>产品<');
  expect(html).toContain('>资源<');
  expect(html).toContain('>模板<');
  expect(html).toContain('>主题<');
  expect(html).toContain('href="/zh-CN/blocks"');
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
  expect(messages.en.footer.templates).toBe('Templates');
  expect(messages['zh-CN'].footer.templates).toBe('模板');
});
