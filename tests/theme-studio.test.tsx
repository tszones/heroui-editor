import { expect, mock, test } from 'bun:test';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { Router } from 'wouter';
import { SiteI18nProvider } from '../site/i18n/provider.tsx';
import { parseDesignSystemCss } from '../site/lib/theme-editor.ts';
import { resolveCatalog } from '../site/lib/theme-strips.ts';
import { THEME_TOKEN_ORDER } from '../site/lib/theme-token-defs.ts';

const catalog = resolveCatalog(fileURLToPath(new URL('..', import.meta.url)));
mock.module('virtual:theme-catalog', () => ({ default: catalog.values }));
mock.module('virtual:theme-catalog.css', () => ({}));

const { ThemesPage } = await import('../site/pages/themes.tsx');
const { themeCss, themeLink } = await import(
  '../site/components/theme-stage/theme-css.ts'
);
const { familyName, nearestRadius } = await import(
  '../site/components/theme-stage/shape-controls.tsx'
);
const { releaseNotes } = await import(
  '../site/components/theme-stage/release-notes.ts'
);
const { messages } = await import('../site/i18n/messages/index.ts');

const presets = Object.keys(catalog.values);
const empty = { light: {}, dark: {}, customCss: '' };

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

test('the stage names the page, every theme and three scenes', () => {
  const html = renderThemes();
  expect(html).toMatch(/<h1[^>]*>Themes<\/h1>/);
  expect(html.match(/<h1[\s>]/g)).toHaveLength(1);
  expect(html.match(/data-preset=/g)).toHaveLength(presets.length);
  expect(html.match(/role="tab"/g)).toHaveLength(3);
  expect(html).toContain('Copy CSS');
});

test('there is one appearance switch with two buttons', () => {
  const html = renderThemes();
  for (const mode of ['Light', 'Dark'])
    expect(html.match(new RegExp(`aria-label="${mode}"`, 'g'))).toHaveLength(1);
});

test('chinese stage is translated', () => {
  const html = renderThemes('zh-CN');
  expect(html).toMatch(/<h1[^>]*>主题<\/h1>/);
  expect(html.match(/<h1[\s>]/g)).toHaveLength(1);
  expect(html).toContain('复制 CSS');
  expect(html).not.toContain('>Components<');
});

test('copied CSS carries every variable of an untouched preset', () => {
  for (const preset of presets) {
    const css = themeCss(preset, empty);
    const parsed = parseDesignSystemCss(css);
    if (!parsed.ok) throw new Error(`${preset} does not parse`);
    for (const mode of ['light', 'dark'] as const)
      for (const token of THEME_TOKEN_ORDER)
        expect(parsed.state[mode][token], `${preset} ${token}`).toBeTruthy();
    expect(css).not.toContain('--site-inter');
  }
});

test('edits win over the preset in copied CSS', () => {
  const edited = { ...empty, light: { '--radius': '2rem' } };
  expect(themeCss('default', edited)).toContain('--radius: 2rem;');
});

test('a shared link carries the preset, the mode and the edits', () => {
  const link = new URL(
    themeLink(
      { preset: 'mint', mode: 'dark' },
      empty,
      'https://editor.test/themes?scheme=light'
    )
  );
  expect(link.searchParams.get('design-system')).toBe('mint');
  expect(link.searchParams.get('scheme')).toBe('dark');
  expect(link.searchParams.get('custom')).toBeTruthy();
});

test('the stage document starts at h2 so the page keeps the only h1', () => {
  for (const locale of ['en', 'zh-CN'] as const) {
    const lines = releaseNotes(messages[locale].poster).split('\n');
    expect(lines[0]).toBe(`## ${messages[locale].poster.title}`);
    expect(lines.filter((line) => /^#(?!#)/.test(line))).toHaveLength(0);
  }
});

test('controls read as names', () => {
  expect(familyName('"Inter Variable", sans-serif')).toBe('Inter');
  expect(nearestRadius('0px')).toBe('0rem');
  expect(nearestRadius('8px')).toBe('0.5rem');
});
