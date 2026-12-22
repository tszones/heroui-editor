import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { accountRoutes, isAccountPath } from '../site/lib/account-routes.ts';
import { renderThemeHtml } from '../site/lib/theme-html.ts';

test('account pages are recognized in both languages', () => {
  for (const route of accountRoutes)
    for (const path of [route, route + '/', '/zh-CN' + route])
      expect(isAccountPath(path), path).toBe(true);
  for (const path of ['/', '/zh-CN', '/themes', '/pricing', '/client', '/docs'])
    expect(isAccountPath(path), path).toBe(false);
});

/** Runs the first-paint script of index.html against a saved custom theme. */
function firstPaint(pathname: string) {
  const html = renderThemeHtml(
    readFileSync(new URL('../site/index.html', import.meta.url), 'utf8')
  );
  const script = html.match(/<script>([\s\S]*?)<\/script>/)?.[1] ?? '';
  const properties = new Map<string, string>();
  const styles: string[] = [];
  const saved = JSON.stringify({
    light: { '--accent': 'saved-accent' },
    dark: {},
    customCss: 'main { display: none }',
  });
  runInNewContext(script, {
    URLSearchParams,
    localStorage: {
      getItem: (key: string) =>
        key === 'heroui-editor-custom-theme' ? saved : null,
    },
    window: { location: { pathname, search: '' } },
    document: {
      documentElement: {
        dataset: {},
        classList: { add() {}, remove() {} },
        style: {
          setProperty: (name: string, value: string) =>
            properties.set(name, value),
        },
      },
      createElement: () => ({ id: '', textContent: '' }),
      head: {
        append: (style: { textContent: string }) =>
          styles.push(style.textContent),
      },
    },
  });
  return { accent: properties.get('--accent'), styles };
}

test('the first paint of account pages keeps the official theme', () => {
  expect(firstPaint('/')).toEqual({
    accent: 'saved-accent',
    styles: ['main { display: none }'],
  });
  for (const path of ['/cli', '/login/', '/zh-CN/cli', '/zh-CN/purchases'])
    expect(firstPaint(path), path).toEqual({ accent: undefined, styles: [] });
});
