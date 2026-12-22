import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { Router } from 'wouter';
import { AccountMenu } from '../site/components/account-menu.tsx';
import { AuthPage, safeNext } from '../site/components/auth-page.tsx';
import { messages } from '../site/i18n/messages/index.ts';
import { SiteI18nProvider } from '../site/i18n/provider.tsx';
import { signInWithEmail } from '../site/lib/account-api.ts';

function render(path: string, node: React.ReactNode) {
  return renderToStaticMarkup(<Router ssrPath={path}>{node}</Router>);
}

function renderLocale(
  locale: 'en' | 'zh-CN',
  path: string,
  node: React.ReactNode
) {
  return renderToStaticMarkup(
    <SiteI18nProvider locale={locale} path={path}>
      <Router base={locale === 'zh-CN' ? '/zh-CN' : ''} ssrPath={path}>
        {node}
      </Router>
    </SiteI18nProvider>
  );
}

test('login redirects stay on internal routes and reject bypass variants', () => {
  expect(safeNext('/pricing')).toBe('/pricing');
  expect(safeNext('/purchases')).toBe('/purchases');
  expect(safeNext('/pricing?plan=pro#buy')).toBe('/pricing?plan=pro#buy');
  expect(safeNext('/docs/introduction?tab=api#examples')).toBe(
    '/docs/introduction?tab=api#examples'
  );
  expect(safeNext('https://evil.example')).toBe('/purchases');
  expect(safeNext('//evil.example')).toBe('/purchases');
  expect(safeNext('/\\evil.example')).toBe('/purchases');
  expect(safeNext('/%5Cevil.example')).toBe('/purchases');
  expect(safeNext('/%2f%2fevil.example')).toBe('/purchases');
  expect(safeNext('/\u0000evil')).toBe('/purchases');
  expect(safeNext('javascript:alert(1)')).toBe('/purchases');
  expect(safeNext(null)).toBe('/purchases');
  for (const raw of [
    '/\\evil.com',
    '/%5Cevil.com',
    '//evil.com',
    'https://evil.com',
    'javascript:alert(1)',
    '/.//evil.com',
    '/a/..//evil.com/login',
    '/%2e//evil.com',
  ]) {
    expect(
      new URL(safeNext(raw), 'https://heroui-editor.tszones.com').origin
    ).toBe('https://heroui-editor.tszones.com');
  }
});

test('header account entry links to login and returns to the current page', () => {
  const html = render('/pricing', <AccountMenu />);
  expect(html).toContain('aria-label="Sign in"');
  expect(html).toContain('href="/login?next=%2Fpricing"');
  const zh = renderLocale('zh-CN', '/pricing', <AccountMenu />);
  expect(zh).toContain('aria-label="登录"');
  expect(zh).toContain('>登录</span>');
});

test('login and register forms expose email, password, GitHub and switch links', () => {
  const login = render('/login?next=%2Fpricing', <AuthPage mode="login" />);
  expect(login).toContain('Sign in');
  expect(login).toContain('name="email"');
  expect(login).toContain('name="password"');
  expect(login).toContain('Continue with GitHub');
  expect(login).toContain('href="/register?next=%2Fpricing"');
  const register = render('/register', <AuthPage mode="register" />);
  expect(register).toContain('Create account');
  expect(register).toContain('name="name"');
  expect(register).toContain('Continue with GitHub');
  expect(register).toContain('href="/login?next=%2Fpurchases"');
});

test('a sign-in GitHub refused is explained and can be retried', () => {
  const cancelled = '/login?next=%2Fpricing&error=access_denied';
  expect(render(cancelled, <AuthPage mode="login" />)).toContain(
    messages.en.account.errors.githubCancelled
  );
  expect(
    renderLocale('zh-CN', '/zh-CN' + cancelled, <AuthPage mode="login" />)
  ).toContain(messages['zh-CN'].account.errors.githubCancelled);
  expect(
    render('/login?error=state_mismatch', <AuthPage mode="login" />)
  ).toContain(messages.en.account.errors.signInFailed);
  expect(render('/login', <AuthPage mode="login" />)).not.toContain(
    'role="alert"'
  );
});

test('Chinese account, login and register pages render localized copy', () => {
  const login = renderLocale(
    'zh-CN',
    '/zh-CN/login?next=%2Fpricing',
    <AuthPage mode="login" />
  );
  expect(login).toContain('登录');
  expect(login).toContain('邮箱');
  expect(login).toContain('密码');
  expect(login).toContain('使用 GitHub 继续');
  expect(login).toContain('创建账号');
  expect(login).toContain('href="/zh-CN/register?next=%2Fpricing"');
  expect(login).not.toContain('Continue with GitHub');
  expect(login).not.toContain('Sign in');
  const register = renderLocale(
    'zh-CN',
    '/zh-CN/register',
    <AuthPage mode="register" />
  );
  expect(register).toContain('创建账号');
  expect(register).toContain('姓名');
  expect(register).toContain('已有账号？');
  expect(register).toContain('href="/zh-CN/login?next=%2Fpurchases"');
  expect(register).not.toContain('Create account');
});

test('account errors are codes translated by the message catalogs', async () => {
  expect(messages['zh-CN'].account.errors.invalidEmailOrPassword).toBe(
    '邮箱或密码不正确。'
  );
  expect(messages['zh-CN'].account.errors.purchasesLoadFailed).toContain(
    '购买记录'
  );
  const originalFetch = globalThis.fetch;
  globalThis.fetch = Object.assign(
    async () =>
      new Response(JSON.stringify({ code: 'INVALID_EMAIL_OR_PASSWORD' }), {
        status: 400,
        headers: { 'content-type': 'application/json' },
      }),
    originalFetch
  );
  try {
    expect(await signInWithEmail('a@example.com', 'bad')).toEqual({
      ok: false,
      error: 'invalidEmailOrPassword',
    });
  } finally {
    globalThis.fetch = originalFetch;
  }
});
