import { expect, test } from 'bun:test';
import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Router } from 'wouter';
import { ProAccessPanel } from '../site/components/pro-token-panel.tsx';
import { SiteI18nProvider } from '../site/i18n/provider.tsx';
import { proCliVersion } from '../site/lib/pro-cli.ts';
import type { ProToken } from '../site/lib/pro-tokens-api.ts';
import { CliCodeForm } from '../site/pages/cli.tsx';

function render(locale: 'en' | 'zh-CN', node: ReactNode) {
  const path = locale === 'zh-CN' ? '/zh-CN/cli' : '/cli';
  return renderToStaticMarkup(
    <SiteI18nProvider locale={locale} path={path}>
      <Router base={locale === 'zh-CN' ? '/zh-CN' : ''} ssrPath={path}>
        {node}
      </Router>
    </SiteI18nProvider>
  );
}

const token: ProToken = {
  id: 'token-1',
  name: 'Build',
  kind: 'ci',
  createdAt: '2026-12-16T00:00:00.000Z',
  lastUsedAt: null,
  revokedAt: null,
};

test('the pnpm commands name the version of the command line in this repository', async () => {
  const manifest = Bun.file(
    new URL('../../heroui-editor-pro-cli/package.json', import.meta.url)
  );
  // The public copy of this package comes without the command line.
  if (!(await manifest.exists())) return;
  expect((await manifest.json()).version).toBe(proCliVersion);
});

test('CLI authorization form shows a short error and never a token', () => {
  const html = render(
    'zh-CN',
    <CliCodeForm
      email="buyer@example.test"
      code="ABCD-EFGH"
      busy={false}
      error="expired"
      success={false}
      onCode={() => {}}
      onSubmit={() => {}}
    />
  );
  expect(html).toContain('这个代码已过期');
  expect(html).toContain('ABCD-EFGH');
  expect(html).not.toContain('hep_');
  // Consent names the account and says when to stop.
  expect(html).toContain('buyer@example.test');
  expect(html).toContain('请不要授权');
  const success = render(
    'en',
    <CliCodeForm
      email="buyer@example.test"
      code="ABCD-EFGH"
      busy={false}
      error={null}
      success
      onCode={() => {}}
      onSubmit={() => {}}
    />
  );
  expect(success).toContain('Continue in the terminal');
  expect(success).not.toContain('Authorize</');
});

test('purchase access panel shows commands and a one-time token outside the list', () => {
  const revealed = 'hep_one_time_value';
  const html = render(
    'en',
    <ProAccessPanel
      licenseKnown
      licensedUntil="2027-12-16T00:00:00.000Z"
      tokens={[token]}
      tokenError={null}
      revealed={revealed}
      name=""
      busy={false}
      onName={() => {}}
      onCreate={() => {}}
      onRevoke={() => {}}
    />
  );
  expect(html).toContain('npx heroui-editor-pro login');
  expect(html).toContain('npx heroui-editor-pro add');
  expect(html).not.toContain('bunx ');
  expect(html).toContain(`pnpm dlx heroui-editor-pro@${proCliVersion}<`);
  expect(html).toContain('Updates through');
  expect(html).toContain(revealed);
  expect(html).toContain('Build');
  expect(html).toContain('Active');
  const list = html.slice(html.indexOf('Build'));
  expect(list).not.toContain(revealed);
});
