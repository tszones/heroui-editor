import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import manifest from '../package.json';
import { agentCommand } from '../scripts/agent.ts';
import { agentFiles, siteOrigin } from '../site/lib/agent-content.ts';
import { freeBlocks, retiredBlocks } from '../site/lib/block-catalog.ts';
import { isStyleId, styleIds } from '../site/lib/component-styles.ts';
import {
  registryFiles,
  registrySourcePath,
  templatePackages,
} from '../site/lib/registry.ts';
import {
  installCommand,
  ownExtensions,
  registryItems,
  registryPath,
} from '../site/lib/registry-catalog.ts';
import { isTemplateId, templateIds } from '../site/lib/template-groups.ts';

const root = join(import.meta.dir, '..');
const origin = siteOrigin();
const files = agentFiles(origin);
const transpiler = new Bun.Transpiler({ loader: 'tsx' });
const declaredPackages = new Set([
  manifest.name,
  ...Object.keys(manifest.dependencies),
]);
const reactPeers = new Set(['react', 'react-dom']);

function packagesImportedBy(item: {
  files: { content: string }[];
}): Set<string> {
  const found = new Set<string>();
  for (const { content } of item.files)
    for (const { path } of transpiler.scanImports(content)) {
      if (/^(?:\.|\/|#|node:|https?:)/.test(path)) continue;
      const name = path.startsWith('@')
        ? path.split('/').slice(0, 2).join('/')
        : path.split('/')[0];
      if (declaredPackages.has(name) && !reactPeers.has(name)) found.add(name);
    }
  return found;
}

function packageNameOf(dependency: string) {
  const at = dependency.indexOf('@', 1);
  return at === -1 ? dependency : dependency.slice(0, at);
}

const names = [
  'basic-editor',
  'format-toolbar',
  ...styleIds,
  ...templateIds,
  ...ownExtensions.map(({ id }) => id),
  ...freeBlocks.map(({ id }) => id),
];

describe('Source registry', () => {
  test('the index, CLI and guide expose exactly the free items', () => {
    const index = JSON.parse(files.get('/r/registry.json') ?? '');
    expect(index.homepage).toBe(origin);
    expect(index.items.map((item: { name: string }) => item.name)).toEqual(
      names
    );
    expect(JSON.parse(agentCommand(['list', '--json']) ?? '').registry).toEqual(
      names
    );
    expect(files.get('/llms.txt')).toContain(origin + '/r/registry.json');
    for (const { name } of registryItems) {
      const json = files.get(registryPath(name));
      expect(json).toBeDefined();
      expect(agentCommand(['registry', name])).toBe(json);
      // Component styles are listed on their own page, as on the site.
      const guide = isStyleId(name)
        ? '/components.md'
        : '/docs/source-registry.md';
      expect(files.get(guide)).toContain(installCommand(name, origin));
    }
    for (const id of [
      ...retiredBlocks.map(({ id }) => id),
      '../index',
      'unlisted',
    ]) {
      expect(files.has('/r/' + id + '.json')).toBe(false);
      expect(agentCommand(['registry', id])).toBeUndefined();
    }
  });
});

describe('Registry files', () => {
  test('the live TSX is installed with the MIT notice under the host components alias', () => {
    const license = readFileSync(join(root, 'LICENSE'), 'utf8').trim();
    for (const entry of registryItems) {
      const item = JSON.parse(files.get(registryPath(entry.name)) ?? '');
      expect(item.name).toBe(entry.name);
      expect(item.type).toBe(entry.type);
      expect(item.files).toHaveLength(entry.files.length);
      for (const [index, file] of entry.files.entries()) {
        const folder = freeBlocks.some(({ id }) => file === id)
          ? 'examples'
          : 'registry';
        const source = readFileSync(
          join(root, 'site', folder, file + '.tsx'),
          'utf8'
        );
        const actual = item.files[index];
        expect(actual.target).toBe('@components/editor/' + file + '.tsx');
        expect(actual.content).toStartWith(source.trimEnd());
        expect(actual.content).toContain(license);
        expect(actual.content).not.toMatch(
          /from ['"](?:lexical|@lexical\/|\.\.\/)|FlashcardPreview|WorkspacePreview/
        );
      }
      const imported = packagesImportedBy(item);
      const isTemplate = isTemplateId(entry.name);
      const dependencyNames = item.dependencies.map(packageNameOf);
      expect(new Set(dependencyNames).size).toBe(item.dependencies.length);
      for (const name of imported) expect(dependencyNames).toContain(name);
      if (isTemplate) {
        expect(item.dependencies.slice(0, templatePackages.length)).toEqual(
          templatePackages
        );
        for (const dependency of item.dependencies.slice(
          templatePackages.length
        ))
          expect(imported.has(dependency)).toBe(true);
      } else {
        expect(new Set(item.dependencies)).toEqual(imported);
      }
      expect(item.dependencies).not.toContain('react');
      expect(item.dependencies).not.toContain('react-dom');
      for (const name of dependencyNames)
        expect(declaredPackages.has(name)).toBe(true);
      // Only a template may be the first thing in a project.
      expect(item.extends).toBe(isTemplate ? 'none' : undefined);
      expect(Object.keys(item.css ?? {})).toEqual(
        isTemplate
          ? ['@import "@heroui/styles"', '@import "heroui-editor/styles.css"']
          : []
      );
    }
  });
});

test('every item names the packages its files import, with core packages first', () => {
  const item = (name: string) =>
    JSON.parse(files.get('/r/' + name + '.json') ?? '');
  expect(item('basic-editor').dependencies).toEqual([
    'heroui-editor',
    '@heroui/react',
    'lucide-react',
  ]);
  expect(item('inline-date').dependencies).toEqual([
    'heroui-editor',
    '@heroui/react',
    'lucide-react',
    '@internationalized/date',
  ]);
  expect(item('slash-menu-list').dependencies).toEqual(['heroui-editor']);
  expect(item('click-to-edit').dependencies).toEqual([
    'heroui-editor',
    '@heroui/react',
  ]);
  expect(item('chat-input').dependencies).toEqual([
    ...templatePackages,
    'lucide-react',
  ]);
  let importedCore = 0;
  let importedReact = 0;
  for (const { name } of registryItems) {
    const entry = item(name);
    const imported = packagesImportedBy(entry);
    expect(entry.dependencies.length).toBeGreaterThan(0);
    if (imported.has('heroui-editor')) {
      importedCore++;
      expect(entry.dependencies).toContain('heroui-editor');
    }
    if (imported.has('@heroui/react')) {
      importedReact++;
      expect(
        entry.dependencies.some((dependency: string) =>
          dependency.startsWith('@heroui/react')
        )
      ).toBe(true);
    }
  }
  expect(importedCore).toBe(registryItems.length);
  expect(importedReact).toBeGreaterThan(0);
});

test('a template asks for the HeroUI version the editor is built with', () => {
  const { dependencies } = JSON.parse(
    readFileSync(join(root, 'package.json'), 'utf8')
  );
  for (const name of ['@heroui/react', '@heroui/styles'])
    expect(templatePackages).toContain(`${name}@${dependencies[name]}`);
});

describe('Source boundaries', () => {
  test('basic editor includes its sibling and needs no remote registry resolution', () => {
    const local = registryFiles('http://localhost:5273');
    const item = JSON.parse(local.get('/r/basic-editor.json') ?? '');
    const toolbar = JSON.parse(local.get('/r/format-toolbar.json') ?? '');
    expect(item.files[0].content).toContain("from './format-toolbar'");
    expect(item.files[1]).toEqual(toolbar.files[0]);
    expect(item.registryDependencies).toBeUndefined();
    expect(item.docs).toContain('http://localhost:5273/docs/installation');
    expect(JSON.stringify(item)).not.toContain(origin);
  });

  test('the registry source loader rejects gallery, unlisted and Pro files', () => {
    for (const file of [
      'examples/basic-editor.tsx',
      'registry/unknown.tsx',
      'components/blocks/workspace-preview.tsx',
    ]) {
      expect(() => registrySourcePath(join(root, 'site', file))).toThrow(
        'Unregistered'
      );
    }
  });
});
