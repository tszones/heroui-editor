import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';

test('the static 404 page keeps site branding, recovery links and saved theme', () => {
  const html = readFileSync(
    new URL('../site/public/404.html', import.meta.url),
    'utf8'
  );
  expect(html).toContain('/icon.png');
  expect(html).toContain('href="/"');
  expect(html).toContain('href="/docs/introduction"');
  expect(html).toContain('href="/examples"');
  expect(html).toContain('heroui-editor-theme');
  expect(html).toContain('dataset.themeResolved');
});
