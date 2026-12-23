import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';

test('the static 404 page keeps site branding, recovery links and saved theme', () => {
  const html = readFileSync(
    new URL('../site/public/404.html', import.meta.url),
    'utf8'
  );
  expect(html).toContain('/favicon-32.png');
  expect(html).toContain('/icon-72.png');
  expect(html).toContain('href="/"');
  expect(html).toContain('href="/docs/introduction"');
  expect(html).toContain('href="/examples"');
  expect(html).toContain('heroui-editor-theme');
  expect(html).toContain('dataset.themeResolved');
  expect(html).toContain('href="/zh-CN"');
  expect(html).toContain('返回首页');
  expect(html).not.toContain('--accent: var(--accent');
  expect(html).toContain('--page-accent: var(--accent, light-dark(');
  expect(html).toContain('--page-accent-fg: var(--accent-foreground, light-');
  expect(html).toContain('background: var(--page-accent)');
  expect(html).toContain('color: var(--page-accent-fg)');
});
