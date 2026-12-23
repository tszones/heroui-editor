import { describe, expect, test } from 'bun:test';
import { createRequire } from 'node:module';
import manifest from '../package.json';
import { type CoreManifestSource, coreManifest } from '../scripts/pack-core.ts';

const require = createRequire(import.meta.url);
function installedVersion(name: string): string {
  return require(name + '/package.json').version;
}

function publicStyleManifest(): CoreManifestSource {
  const source = structuredClone(manifest);
  const dependencies: Record<string, string> = { ...source.dependencies };
  for (const [name, spec] of Object.entries(dependencies)) {
    if (spec.startsWith('catalog:')) {
      dependencies[name] = `^${installedVersion(name)}`;
    }
  }
  for (const name of ['katex', 'lucide-react', 'lexical', '@lexical/react']) {
    dependencies[name] = `^${installedVersion(name)}`;
  }
  return { ...source, dependencies };
}

const releaseExports = {
  '.': { types: './dist/index.d.ts', import: './dist/index.js' },
  './runtime': {
    types: './dist/runtime.d.ts',
    import: './dist/runtime.js',
  },
  './table': { types: './dist/table.d.ts', import: './dist/table.js' },
  './blocks': {
    types: './dist/block-editor-entry.d.ts',
    import: './dist/block-editor-entry.js',
  },
  './extend': { types: './dist/extend.d.ts', import: './dist/extend.js' },
  './locales/zh-CN': {
    types: './dist/locales/zh-cn.d.ts',
    import: './dist/locales/zh-cn.js',
  },
  './locales/zh-TW': {
    types: './dist/locales/zh-tw.d.ts',
    import: './dist/locales/zh-tw.js',
  },
  './locales/ja': {
    types: './dist/locales/ja.d.ts',
    import: './dist/locales/ja.js',
  },
  './locales/ko': {
    types: './dist/locales/ko.d.ts',
    import: './dist/locales/ko.js',
  },
  './locales/es': {
    types: './dist/locales/es.d.ts',
    import: './dist/locales/es.js',
  },
  './locales/fr': {
    types: './dist/locales/fr.d.ts',
    import: './dist/locales/fr.js',
  },
  './locales/de': {
    types: './dist/locales/de.d.ts',
    import: './dist/locales/de.js',
  },
  './locales/pt-BR': {
    types: './dist/locales/pt-br.d.ts',
    import: './dist/locales/pt-br.js',
  },
  './locales/ar': {
    types: './dist/locales/ar.d.ts',
    import: './dist/locales/ar.js',
  },
  './migrate': {
    types: './dist/migrate.d.ts',
    import: './dist/migrate.js',
  },
  './zip': { types: './dist/zip.d.ts', import: './dist/zip.js' },
  './docx': { types: './dist/docx.d.ts', import: './dist/docx.js' },
  './word': { types: './dist/word.d.ts', import: './dist/word.js' },
  './reader': { types: './dist/reader.d.ts', import: './dist/reader.js' },
  './reader/code': {
    types: './dist/reader-code.d.ts',
    import: './dist/reader-code.js',
  },
  './reader/math': {
    types: './dist/reader-math.d.ts',
    import: './dist/reader-math.js',
  },
  './reader/mermaid': {
    types: './dist/reader-mermaid.d.ts',
    import: './dist/reader-mermaid.js',
  },
  './reader/lightbox': {
    types: './dist/reader-lightbox.d.ts',
    import: './dist/reader-lightbox.js',
  },
  './styles.css': './styles.css',
  './reader.css': './dist/reader.css',
  './package.json': './package.json',
};

function expectManifestContract(source: CoreManifestSource) {
  const local = coreManifest(false, source);
  const release = coreManifest(true, source);
  expect(local.private).toBe(true);
  expect('publishConfig' in local).toBe(false);
  expect('private' in release).toBe(false);
  expect(release.publishConfig).toEqual({ access: 'public' });
  expect(release.name).toBe('heroui-editor');
  expect(release.version).toBe('0.12.1');
  expect(local.version).toBe('0.12.1');
  expect(release.description).toContain('React 19');
  expect(release.keywords).toEqual([
    'block-editor',
    'heroui',
    'lexical',
    'react',
    'rich-text',
    'tailwindcss',
  ]);
  expect(release.author).toBe('Tszones');
  expect(release.bugs).toEqual({
    url: 'https://github.com/tszones/heroui-editor/issues',
  });
  expect(release.sideEffects).toEqual(['*.css', './dist/prism-global.js']);
  expect(local.keywords).toEqual(release.keywords);
  expect(local.author).toBe('Tszones');
  expect(local.private).toBe(true);
  expect(release.homepage).toBe('https://heroui-editor.tszones.com');
  expect(release.repository.url).toBe(
    'git+https://github.com/tszones/heroui-editor.git'
  );
  expect(release.files).toEqual([
    'dist',
    'src',
    'bin',
    'styles.css',
    'CHANGELOG.md',
    'THIRD_PARTY_NOTICES.md',
  ]);
  expect(release.bin).toEqual({ 'heroui-editor': './bin/heroui-editor.js' });
  expect(release.exports).toEqual(releaseExports);
  expect(JSON.stringify(release)).not.toMatch(
    /catalog:|workspace:|file:|link:/
  );
  expectDependencyContract(local, release);
}

type Manifest = ReturnType<typeof coreManifest>;

function expectDependencyContract(local: Manifest, release: Manifest) {
  expect(release.peerDependencies).toEqual({
    react: '^19.0.0',
    'react-dom': '^19.0.0',
    tailwindcss: '>=4.0.0',
    '@heroui/react': '^3.0.0',
    '@heroui/styles': '^3.0.0',
  });
  expect(release.dependencies).not.toHaveProperty('@heroui/react');
  expect(release.dependencies).not.toHaveProperty('@heroui/styles');
  expect(release.dependencies).not.toHaveProperty('@modelcontextprotocol/sdk');
  expect(local.dependencies).not.toHaveProperty('@modelcontextprotocol/sdk');
  expect(release.dependencies.lexical).toBe(installedVersion('lexical'));
  expect(release.dependencies.katex).toBe(installedVersion('katex'));
  expect(release.dependencies['lucide-react']).toBe(
    installedVersion('lucide-react')
  );
  for (const name of ['lexical', 'katex', 'lucide-react', '@lexical/react']) {
    expect(release.dependencies[name]).toBe(installedVersion(name));
    expect(release.dependencies[name]).toMatch(/^\d+\.\d+\.\d+$/);
    expect(local.dependencies[name]).toBe(installedVersion(name));
  }
  expect(release.dependencies.prismjs).toMatch(/^\d+\.\d+\.\d+$/);
  expect(release.dependencies.mermaid).toBe('^' + installedVersion('mermaid'));
  // yarn 1 leaves HeroUI without these unless a package asks for them.
  expect(release.dependencies).toMatchObject({
    '@internationalized/date': '^3.12.0',
    'react-aria': '^3.47.0',
    'react-aria-components': '^1.16.0',
  });
}

describe('Core package manifest', () => {
  test('local archives stay private while npm releases publish source and builds', () => {
    expectManifestContract(manifest);
  });

  test('public exported manifest with range dependencies resolves exact core versions', () => {
    const source = publicStyleManifest();
    expect(source.dependencies.katex).toMatch(/^\^/);
    expect(source.dependencies['lucide-react']).toMatch(/^\^/);
    expect(source.dependencies.lexical).toMatch(/^\^/);
    expectManifestContract(source);
  });
});
