import { expect, test } from 'bun:test';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { SHELL_SOURCES, routeUtilities } from '../scripts/route-utilities.ts';

const root = join(import.meta.dir, '..');
const routes = routeUtilities();

function missingSources(css: string, required: string[]) {
  const sources = [...css.matchAll(/^@source "(\.\.\/[^"\n]+)";$/gm)].map(
    ([, source]) => source.replace(/\/$/, '')
  );
  return required.filter(
    (file) =>
      !sources.some(
        (source) => file === source || file.startsWith(`${source}/`)
      )
  );
}

test('every page imports the route utilities written for it', () => {
  for (const [name, content] of routes) {
    const file = join(root, 'site/route-utilities', name);
    expect(
      readFileSync(file, 'utf8'),
      `${name}: run bun run route-utilities`
    ).toBe(content);
  }
  const files = readdirSync(join(root, 'site/route-utilities')).filter((name) =>
    name.endsWith('.css')
  );
  expect(files.sort()).toEqual([...routes.keys()].sort());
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
  const page = readFileSync(join(root, 'site/pages/landing.tsx'), 'utf8');
  const components = [
    ...page.matchAll(/from ['"](\.\.\/components\/landing\/[^'"]+\.tsx)['"]/g),
  ].map(([, file]) => file);
  expect(components.length).toBeGreaterThan(0);
  expect(
    missingSources(routes.get('landing.css') ?? '', [
      '../app.tsx',
      '../pages/landing.tsx',
      ...components,
    ])
  ).toEqual([]);
  // The editor package's classes arrive with site/editor-styles.css, injected
  // into the modules that import the editor (see vite.config.ts).
  for (const [name, content] of routes) {
    expect(content, name).not.toContain('@source "../src"');
    expect(content, name).not.toContain('@source "./src"');
  }
});

test('a source directory covers its children, but a sibling or a partial list does not', () => {
  const required = [
    '../components/landing/title.tsx',
    '../components/landing/film.tsx',
  ];
  const files = required.map((file) => `@source "${file}";`);
  expect(missingSources('@source "../components/landing";', required)).toEqual(
    []
  );
  expect(missingSources(files.join('\n'), required)).toEqual([]);
  expect(
    missingSources(`${files[0]}\n@source "../components/land";`, required)
  ).toEqual([required[1]]);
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
