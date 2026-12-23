import { expect, test } from 'bun:test';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import {
  SHELL_SOURCES,
  routeUtilities,
} from '../scripts/route-utilities.ts';

const root = join(import.meta.dir, '..');

test('every page imports the route utilities written for it', () => {
  const expected = routeUtilities();
  for (const [name, content] of expected) {
    const file = join(root, 'site/route-utilities', name);
    expect(readFileSync(file, 'utf8')).toBe(content);
  }
  const files = readdirSync(join(root, 'site/route-utilities')).filter((name) =>
    name.endsWith('.css')
  );
  expect(files.sort()).toEqual([...expected.keys()].sort());
  for (const page of readdirSync(join(root, 'site/pages')).filter((name) =>
    name.endsWith('.tsx')
  )) {
    const source = readFileSync(join(root, 'site/pages', page), 'utf8');
    expect(source).toContain(
      `import '../route-utilities/${page.replace(/\.tsx$/, '.css')}';`
    );
  }
});

test('route utilities scan the shell and reach the editor through its own sheet', () => {
  const routes = routeUtilities();
  const landing = routes.get('landing.css');
  expect(landing).toContain('@source "../app.tsx";');
  expect(landing).toContain('@source "../components/landing";');
  // The editor package's classes arrive with site/editor-styles.css, injected
  // into the modules that import the editor (see vite.config.ts).
  for (const [name, content] of routes) {
    expect(content, name).not.toContain('@source "../src"');
    expect(content, name).not.toContain('@source "./src"');
  }
});

test('the entry stylesheet scans the same shell sources', () => {
  const css = readFileSync(join(root, 'site/styles.css'), 'utf8');
  const sources = [...css.matchAll(/^@source "([^"]+)";$/gm)].map(
    (match) => match[1]
  );
  expect(sources.sort()).toEqual(
    SHELL_SOURCES.map((file) => `./${file}`).sort()
  );
});
