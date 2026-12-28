import { expect, test } from 'bun:test';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'postcss';
import { styleIds } from '../site/lib/component-styles.ts';
import { inlineChips, inlineParts } from '../site/lib/inline-chips.ts';
import { generatePlaygroundCode } from '../site/lib/playground-code.ts';
import {
  defaultPlaygroundConfig,
  withKind,
} from '../site/lib/playground-config.ts';
import { type ProjectParts, projectFiles } from '../site/lib/project-files.ts';
import { readyBlocks, readyParts } from '../site/lib/ready-blocks.ts';
import { appCode, styleUsage } from '../site/lib/style-usage.ts';
import { zipFiles } from '../site/lib/zip-files.ts';
import { starterFiles } from '../site/ui/shadcn/project.ts';
import { openZip } from '../src/zip.ts';

const root = join(import.meta.dir, '..');
const read = (file: string) => Bun.file(join(root, file)).text();
const example = join(root, 'examples/vite');
const base = Object.fromEntries(
  await Promise.all(
    readdirSync(example, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) =>
        join(entry.parentPath, entry.name)
          .slice(example.length + 1)
          .replaceAll('\\', '/')
      )
      .filter((path) => !/^(node_modules|dist)\//.test(path))
      .map(async (path) => [path, await read(`examples/vite/${path}`)])
  )
);

const project = (parts: Partial<ProjectParts>) =>
  projectFiles({
    base,
    version: '1.2.3',
    iconsVersion: '0.561.0',
    app: '',
    readme: '# Editor\n',
    ...parts,
  });

test('a project names exact versions', () => {
  const app = "import { Star } from 'lucide-react';";
  const { dependencies, devDependencies } = JSON.parse(
    project({ app })['package.json']
  );
  for (const version of Object.values({ ...dependencies, ...devDependencies }))
    expect(version).toMatch(/^\d+\.\d+\.\d+$/);
  expect(devDependencies).toHaveProperty('@types/node');
  expect(dependencies['heroui-editor']).toBe('1.2.3');
  expect(project({})['src/index.css']).toContain(
    '[data-editor-floating-toolbar][data-state="closed"] {\n  pointer-events: none;'
  );
  expect(dependencies['lucide-react']).toBe('0.561.0');
  expect(
    JSON.parse(project({})['package.json']).dependencies
  ).not.toHaveProperty('lucide-react');
});

test('the standalone shadcn/ui project contains its own controls and styles', () => {
  const { dependencies, devDependencies } = JSON.parse(
    starterFiles['package.json']
  );
  expect(devDependencies).toHaveProperty('@types/node');
  expect(JSON.parse(starterFiles['tsconfig.json']).compilerOptions.strict).toBe(
    true
  );
  const css = starterFiles['src/index.css'];
  expect(css).not.toContain('@import');
  parse(css).walkRules((rule) => {
    for (const selector of rule.selectors)
      expect(selector).toMatch(/^\.notes-(editor|commands)\b/);
  });
  expect(starterFiles['src/app.tsx']).toContain("from './button'");
  expect(starterFiles['src/button.tsx']).toContain(
    "from '@radix-ui/react-slot'"
  );
  const parser = new Bun.Transpiler({ loader: 'tsx' });
  for (const [file, code] of Object.entries(starterFiles)) {
    if (!file.endsWith('.tsx')) continue;
    for (const { path } of parser.scanImports(code)) {
      if (path.startsWith('.')) continue;
      const name = path
        .split('/')
        .slice(0, path.startsWith('@') ? 2 : 1)
        .join('/');
      expect(dependencies[name], `${file} imports ${path}`).toMatch(
        /^\d+\.\d+\.\d+$/
      );
    }
  }
  expect(
    Object.keys({ ...dependencies, ...devDependencies }).filter((name) =>
      /^(?:@heroui(?:-pro)?\/|heroui-editor|tailwindcss)/.test(name)
    )
  ).toEqual([]);
});

test('the icons are the ones this site is built with', async () => {
  const { version } = await Bun.file(
    Bun.resolveSync('lucide-react/package.json', root)
  ).json();
  expect(await read('site/components/project/project-source.ts')).toContain(
    `iconsVersion: '${version}'`
  );
});

test('a sample is written so that it reads back the same', async () => {
  const sample = ['A `code` \\ $', '{value} $5\n\n中文'].join('');
  const text = project({ sample })['src/sample.ts'];
  const url = `data:text/javascript,${encodeURIComponent(text)}`;
  expect((await import(url)).sample).toBe(sample);
});

test('copied styles are found under the name their code uses', () => {
  const files = project({
    sources: { 'table-zebra': 'export const zebra = 1' },
  });
  expect(files['src/components/editor/table-zebra.tsx']).toContain('zebra');
  expect(files['tsconfig.json']).toContain('"@/*": ["./src/*"]');
  expect(files['vite.config.ts']).toContain('tsconfigPaths: true');
  expect(project({})).toMatchObject({
    'vite.config.ts': base['vite.config.ts'],
  });
});

test('the code to run is the code to copy, with a document', () => {
  for (const kind of ['full', 'document', 'chat'] as const) {
    const config = withKind(defaultPlaygroundConfig, kind);
    const run = generatePlaygroundCode(config, undefined, {}, true);
    const shown = run
      .split('\n')
      .filter((line) => !/\bsample\b/.test(line))
      .join('\n');
    expect(shown).toBe(generatePlaygroundCode(config));
    expect(run.includes('defaultValue={sample}')).toBe(kind !== 'chat');
  }
});

test('every style of the Components page runs in a file of its own', async () => {
  const known = [
    ...Object.keys(JSON.parse(project({})['package.json']).dependencies),
    'lucide-react',
  ];
  const parser = new Bun.Transpiler({ loader: 'tsx' });
  for (const id of styleIds) {
    const source = await read(`site/registry/${id}.tsx`);
    const app = appCode(styleUsage(id, source) ?? '');
    expect(app, id).toContain('defaultValue={sample}');
    for (const { path } of [
      ...parser.scanImports(app),
      ...parser.scanImports(source),
    ]) {
      if (/^(\.|@\/|react\/jsx)/.test(path)) continue;
      expect(known, `${id}: ${path}`).toContain(
        path
          .split('/')
          .slice(0, path.startsWith('@') ? 2 : 1)
          .join('/')
      );
    }
  }
  for (const { id } of [...readyBlocks, ...inlineChips])
    for (const file of [id, ...(readyParts[id] ?? inlineParts[id] ?? [])])
      for (const { path } of parser.scanImports(
        await read(`site/registry/${file}.tsx`)
      ))
        if (path.startsWith('./'))
          expect([
            `./${id}`,
            ...(readyParts[id] ?? inlineParts[id] ?? []).map((n) => `./${n}`),
          ]).toContain(path.replace(/\.tsx$/, ''));
});

test('the download opens as a .zip with every file', async () => {
  const files = project({ sample: '中文 — `x`' });
  const zip = await openZip(zipFiles('my-editor', files));
  const names = zip.files.map(({ name }) => name);
  expect(names).toEqual(Object.keys(files).map((path) => `my-editor/${path}`));
  for (const [path, text] of Object.entries(files))
    expect(
      new TextDecoder().decode(
        (await zip.read(`my-editor/${path}`)) ?? undefined
      )
    ).toBe(text);
});
