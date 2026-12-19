import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { Router } from 'wouter';
import { AuthPage } from '../site/components/auth-page.tsx';
import { SettingSwitch } from '../site/components/playground/config-fields.tsx';
import { SiteI18nProvider } from '../site/i18n/provider.tsx';
import { Seo } from '../site/i18n/seo.tsx';
import { agentFiles, siteOrigin } from '../site/lib/agent-content.ts';
import { exampleLabel } from '../site/lib/example-label.ts';
import { browserRoutes } from '../site/lib/markdown-routes.ts';

test('SettingSwitch links its hint through aria-describedby', () => {
  const html = renderToStaticMarkup(
    <SettingSwitch
      label="Comments"
      hint="Show comments in the document."
      selected={false}
      onChange={() => {}}
    />
  );
  const hintId = html.match(
    /<p id="([^"]+)" class="playground-setting-hint">/
  )?.[1];
  expect(hintId).toBeTruthy();
  expect(html).toMatch(
    new RegExp(`<input[^>]*aria-describedby="[^"]*${hintId}"[^>]*role="switch"`)
  );
  const withoutHint = renderToStaticMarkup(
    <SettingSwitch label="Comments" selected={true} onChange={() => {}} />
  );
  expect(withoutHint).not.toContain('playground-setting-hint');
});

test('example labels preserve natural casing from their source slug', () => {
  expect(exampleLabel('basic-editor')).toBe('basic editor');
  expect(exampleLabel('sheet-editor')).toBe('sheet editor');
});

test('Seo and SiteI18nProvider do not touch the DOM during render or SSR', () => {
  let touched = false;
  const fakeDocument = {
    get title() {
      touched = true;
      return '';
    },
    set title(_value: string) {
      touched = true;
    },
    documentElement: {
      get lang() {
        touched = true;
        return 'en';
      },
      set lang(_value: string) {
        touched = true;
      },
      get dir() {
        touched = true;
        return 'ltr';
      },
      set dir(_value: string) {
        touched = true;
      },
    },
    head: {
      querySelectorAll() {
        touched = true;
        return [];
      },
    },
  };
  const original = Object.getOwnPropertyDescriptor(globalThis, 'document');
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: fakeDocument,
  });
  try {
    const html = renderToStaticMarkup(
      <SiteI18nProvider locale="zh-CN" path="/login">
        <Router ssrPath="/zh-CN/login">
          <Seo
            title="登录 | HeroUI Editor"
            description="查看购买记录"
            noindex
          />
          <AuthPage mode="login" />
        </Router>
      </SiteI18nProvider>
    );
    expect(html).toContain('登录');
    expect(touched).toBe(false);
  } finally {
    if (original) Object.defineProperty(globalThis, 'document', original);
    else delete (globalThis as { document?: unknown }).document;
  }
});

test('feedback has English and Chinese static-asset fallbacks for direct navigation', () => {
  const redirects = agentFiles(siteOrigin()).get('/_redirects');
  expect(redirects).toContain('/feedback / 200');
  expect(redirects).toContain('/zh-CN/feedback / 200');
});

test('admin has English and Chinese static-asset fallbacks for direct navigation', () => {
  const redirects = agentFiles(siteOrigin()).get('/_redirects');
  expect(redirects).toContain('/admin / 200');
  expect(redirects).toContain('/zh-CN/admin / 200');
});

test('sitemap excludes private account pages', () => {
  const files = agentFiles(siteOrigin());
  const sitemap = files.get('/sitemap.xml') ?? '';
  for (const route of ['/login', '/register', '/purchases', '/admin']) {
    expect(browserRoutes).not.toContain(route);
    expect(sitemap).not.toContain(route);
  }
  expect(files.get('/_redirects')).toContain('/login / 200');
  expect(
    readFileSync(new URL('../site/i18n/README.md', import.meta.url), 'utf8')
  ).toContain('messages');
});
