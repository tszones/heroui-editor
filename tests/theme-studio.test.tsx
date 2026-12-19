import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { Router } from 'wouter';
import { SiteI18nProvider } from '../site/i18n/provider.tsx';
import { ThemesPage } from '../site/pages/themes.tsx';

function renderThemes(locale: 'en' | 'zh-CN' = 'en') {
  const path = locale === 'zh-CN' ? '/zh-CN/themes' : '/themes';
  return renderToStaticMarkup(
    <SiteI18nProvider locale={locale} path={path}>
      <Router base={locale === 'zh-CN' ? '/zh-CN' : ''} ssrPath="/themes">
        <ThemesPage />
      </Router>
    </SiteI18nProvider>
  );
}

test('theme studio keeps advanced tokens collapsed and shows examples', () => {
  const html = renderThemes();
  expect(html).toContain('Randomize');
  expect(html).toContain('Default');
  expect(html).toContain('Components');
  expect(html).toContain('themes-workspace');
  expect(html).toContain('themes-mobile-only');
  expect(html).toContain('data-themes-disclosure="tokens"');
  expect(html).toMatch(
    /data-themes-disclosure="tokens"[^>]*aria-expanded="false"/
  );
  expect(html).toMatch(
    /data-themes-disclosure="tokens"[\s\S]{0,2500}hidden=""/
  );
});

test('chinese theme studio uses translated scene and settings labels', () => {
  const html = renderThemes('zh-CN');
  expect(html).toContain('随机');
  expect(html).toContain('主题设置');
  expect(html).toContain('组件');
  expect(html).toContain('编辑器');
  expect(html).not.toContain('>Components<');
  expect(html).not.toContain('>Editor<');
});
