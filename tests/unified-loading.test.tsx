import { expect, test } from 'bun:test';
import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Router } from 'wouter';
import {
  type AuthActions,
  CredentialFields,
  GithubAndSwitch,
} from '../site/components/auth-page.tsx';
import { DocumentExampleLoading } from '../site/components/docs/document-example.tsx';
import { DocsLoading } from '../site/components/docs/loading.tsx';
import { DocsSearchFallback } from '../site/components/docs/search.tsx';
import {
  LoadingIcon,
  LoadingStatus,
} from '../site/components/loading-icon.tsx';
import { PlaygroundReviewPanels } from '../site/components/playground/review-panels.tsx';
import { editorMessagesFor } from '../site/i18n/editor-messages.ts';
import { SiteI18nProvider } from '../site/i18n/provider.tsx';
import type { Purchase } from '../site/lib/account-api.ts';
import { playgroundPresets } from '../site/lib/playground-presets.ts';
import {
  OrderCard,
  PurchaseList,
  PurchasesPage,
} from '../site/pages/purchases.tsx';
import { EditorMessagesProvider } from '../src/editor-messages.tsx';
import { ImageSubmitButton } from '../src/image-submit-button.tsx';

type Locale = 'en' | 'zh-CN';

function visible(html: string) {
  return html
    .replace(
      /<[a-z]+[^>]*class="[^"]*\bsr-only\b[^"]*"[^>]*>[\s\S]*?<\/[a-z]+>/g,
      ''
    )
    .replace(/aria-(?:label|describedby)="[^"]*"/g, '');
}

function renderLocale(locale: Locale, path: string, node: ReactNode) {
  return renderToStaticMarkup(
    <SiteI18nProvider locale={locale} path={path}>
      <Router base={locale === 'zh-CN' ? '/zh-CN' : ''} ssrPath={path}>
        {node}
      </Router>
    </SiteI18nProvider>
  );
}

function authActions(
  pending: AuthActions['pending'],
  isLogin = true
): AuthActions {
  return {
    isLogin,
    name: '',
    setName: () => {},
    email: '',
    setEmail: () => {},
    password: '',
    setPassword: () => {},
    error: null,
    pending,
    submit: async () => {},
    github: async () => {},
  };
}

const order: Purchase = {
  orderId: 'e2e-order-available',
  version: '0.3.0',
  terms: 'blocks-pro-commercial-1',
  cents: 2900,
  currency: 'usd',
  status: 'available',
  createdAt: '2026-12-16T10:00:00.000Z',
};

test('LoadingIcon renders only a spinner with a polite sr-only label', () => {
  const html = renderToStaticMarkup(<LoadingIcon size="lg" label="Loading…" />);
  expect(html).toContain('data-slot="spinner"');
  expect(html).toContain('spinner--lg');
  expect(html).toContain('spinner--accent');
  expect(html).toContain('<output');
  expect(html).toContain('aria-live="polite"');
  expect(html).toContain('<span class="sr-only">Loading…</span>');
  expect(visible(html)).not.toContain('Loading');
});

test('LoadingIcon supports decorative inline use and custom colors', () => {
  const html = renderToStaticMarkup(
    <LoadingIcon decorative color="current" size="sm" />
  );
  expect(html).toContain('data-slot="spinner"');
  expect(html).toContain('spinner--sm');
  expect(html).toContain('spinner--current');
  expect(html).toContain('aria-hidden="true"');
  expect(html).not.toContain('sr-only');
});

test('LoadingStatus announces only to assistive technology', () => {
  const html = renderToStaticMarkup(<LoadingStatus label="Saving…" />);
  expect(html).toContain('<output');
  expect(html).toContain('aria-live="polite"');
  expect(visible(html)).not.toContain('Saving');
});

test('route and docs loading use the spinner without visible loading words', () => {
  const html = renderLocale('zh-CN', '/zh-CN/docs/blocks', <DocsLoading />);
  expect(html).toContain('data-slot="spinner"');
  expect(html).toContain('docs-loading-feedback');
  expect(html).toContain('aria-live="polite"');
  expect(html).toContain('正在加载…');
  expect(visible(html)).not.toContain('正在加载');
  expect(visible(html)).not.toContain('Loading');
});

test('search fallback centers a spinner with no loading copy', () => {
  const html = renderLocale(
    'zh-CN',
    '/zh-CN/docs/blocks',
    <DocsSearchFallback />
  );
  expect(html).toContain('data-slot="spinner"');
  expect(html).toContain('spinner--md');
  expect(html).toContain('正在加载…');
  expect(visible(html)).not.toContain('正在加载');
});

test('document example loading shows no visible preparing copy', () => {
  const html = renderLocale('en', '/docs/blocks', <DocumentExampleLoading />);
  expect(html).toContain('data-slot="spinner"');
  expect(html).toContain('spinner--sm');
  expect(html).toContain('Preparing document output…');
  expect(visible(html)).not.toContain('Preparing document output');
});

test('landing placeholder reserves space with a centered spinner', async () => {
  const css = await Bun.file(
    new URL('../site/pages/landing-demo.css', import.meta.url)
  ).text();
  expect(css).toContain('align-items: center');
  expect(css).toContain('justify-content: center');
  expect(css).not.toContain('display: block');
});

test('login form pending keeps its label, disables and shows a spinner', () => {
  const html = renderLocale(
    'en',
    '/login',
    <CredentialFields state={authActions('form')} />
  );
  expect(html).toContain('data-slot="spinner"');
  expect(html).toContain('>Sign in</span>');
  expect(html).toContain('data-busy="true"');
  expect(html).toContain('disabled');
  expect(html).toContain('Signing in…');
  expect(visible(html)).not.toContain('Signing in');
});

test('register form pending keeps its label and translated status', () => {
  const html = renderLocale(
    'zh-CN',
    '/zh-CN/register',
    <CredentialFields state={authActions('form', false)} />
  );
  expect(html).toContain('data-slot="spinner"');
  expect(html).toContain('>创建账号</span>');
  expect(html).toContain('正在创建账号…');
  expect(visible(html)).not.toContain('正在创建账号');
});

test('GitHub pending keeps the stable label and announces redirect status', () => {
  const en = renderLocale(
    'en',
    '/login',
    <GithubAndSwitch state={authActions('github')} next="/purchases" />
  );
  expect(en).toContain('data-slot="spinner"');
  expect(en).toContain('>Continue with GitHub</span>');
  expect(en).toContain('data-busy="true"');
  expect(en).toContain('Redirecting…');
  expect(visible(en)).not.toContain('Redirecting');
  const zh = renderLocale(
    'zh-CN',
    '/zh-CN/login',
    <GithubAndSwitch state={authActions('github')} next="/purchases" />
  );
  expect(zh).toContain('>使用 GitHub 继续</span>');
  expect(visible(zh)).not.toContain('正在跳转');
});

test('idle auth actions show no spinner or loading status', () => {
  const html = renderLocale(
    'en',
    '/login',
    <>
      <CredentialFields state={authActions(null)} />
      <GithubAndSwitch state={authActions(null)} next="/purchases" />
    </>
  );
  expect(html).not.toContain('data-slot="spinner"');
  expect(html).not.toContain('Signing in…');
  expect(html).not.toContain('Redirecting…');
});

test('purchase loading regions render centered spinners without copy', () => {
  const page = renderLocale('en', '/purchases', <PurchasesPage />);
  expect(page).toContain('data-slot="spinner"');
  expect(page).toContain('spinner--md');
  expect(page).toContain('Loading account…');
  expect(visible(page)).not.toContain('Loading account');
  const list = renderLocale(
    'zh-CN',
    '/zh-CN/purchases',
    <PurchaseList userId="user-1" />
  );
  expect(list).toContain('data-slot="spinner"');
  expect(list).toContain('正在加载购买记录…');
  expect(visible(list)).not.toContain('正在加载购买记录');
});

test('download busy keeps Download archive and exposes busy state', () => {
  const html = renderLocale(
    'zh-CN',
    '/zh-CN/purchases',
    <OrderCard order={order} busy onDownload={() => {}} />
  );
  expect(html).toContain('data-slot="spinner"');
  expect(html).toContain('>下载压缩包</span>');
  expect(html).toContain('data-busy="true"');
  expect(html).toContain('disabled');
  expect(html).toContain('正在准备下载…');
  expect(visible(html)).not.toContain('正在准备下载');
  expect(visible(html)).not.toContain('Preparing download');
});

test('idle download card shows its icon and stable label with no spinner', () => {
  const html = renderLocale(
    'en',
    '/purchases',
    <OrderCard order={order} busy={false} onDownload={() => {}} />
  );
  expect(html).not.toContain('data-slot="spinner"');
  expect(html).toContain('Download archive');
  expect(html).not.toContain('Preparing download…');
});

test('playground review panels show small spinners while editor is null', () => {
  const config = playgroundPresets.find(
    (preset) => preset.id === 'full'
  )?.config;
  expect(config).toBeDefined();
  const html = renderLocale(
    'en',
    '/playground',
    <PlaygroundReviewPanels
      editor={null}
      config={config as NonNullable<typeof config>}
      onSuggest={() => {}}
    />
  );
  expect(html.match(/data-slot="spinner"/g)?.length).toBe(2);
  expect(html).toContain('spinner--sm');
  expect(html).toContain('Loading playground…');
  expect(visible(html)).not.toContain('Loading playground');
});

test('image dialog busy uses one spinner, stable label and sr-only status', () => {
  const html = renderToStaticMarkup(
    <ImageSubmitButton busy disabled initial={{ src: '/a.png', altText: '' }} />
  );
  expect(html.match(/data-slot="spinner"/g)?.length).toBe(1);
  expect(html).toContain('data-pending="true"');
  expect(html).toContain('data-busy="true"');
  expect(html).toMatch(/aria-describedby="[^"]+"/);
  expect(html).toContain('>Save</span>');
  expect(html).toMatch(/id="[^"]+" class="sr-only">Uploading…<\/span>/);
  expect(visible(html)).not.toContain('Uploading');
  expect(visible(html)).not.toContain('Save Uploading');
});

test('image dialog insert stays translated and idle without a spinner', () => {
  const html = renderToStaticMarkup(
    <EditorMessagesProvider messages={editorMessagesFor('zh-CN')}>
      <ImageSubmitButton busy={false} />
    </EditorMessagesProvider>
  );
  expect(html).not.toContain('data-slot="spinner"');
  expect(html).toContain('插入');
  expect(html).not.toContain('上传中…');
});
