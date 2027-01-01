import { beforeAll, expect, test } from 'bun:test';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';
import { build } from 'vite';
import type { retryImport } from '../src/retry-import.ts';

const origin = 'https://example.test';
const entry = origin + '/assets/main.js';

// Use the client transform on the real file next to src/index.ts. A source-only
// test misses Vite resolving a directory as an asset. Record imports offline.
async function builtRetry() {
  const result = await build({
    configFile: false,
    publicDir: false,
    root: join(import.meta.dir, '..'),
    logLevel: 'silent',
    plugins: [
      {
        name: 'record-retry-url',
        renderDynamicImport: () => ({ left: 'Promise.resolve(', right: ')' }),
        resolveImportMeta: (key) => (key === 'url' ? JSON.stringify(entry) : null),
      },
    ],
    build: {
      write: false,
      modulePreload: false,
      rollupOptions: {
        input: join(import.meta.dir, '../src/retry-import.ts'),
        preserveEntrySignatures: 'strict',
        output: { format: 'iife', name: 'fixture' },
      },
    },
  });
  if (!('output' in result)) throw new Error('Expected one client bundle');
  const chunk = result.output.find((item) => item.type === 'chunk');
  if (!chunk) throw new Error('Missing retry code');
  const context = { URL, TypeError, window: {}, location: { origin } };
  const retry = runInNewContext(chunk.code + '\nfixture.retryImport', context);
  return {
    retry: retry as typeof retryImport,
    files: result.output.map((item) => item.fileName),
  };
}

let fixture: Awaited<ReturnType<typeof builtRetry>>;
beforeAll(async () => {
  fixture = await builtRetry();
});

const failure = (url: string) =>
  new TypeError('Failed to fetch dynamically imported module: ' + url);

for (const name of ['table-figures', 'language-menu']) {
  test(`a failed ${name} import gets a fresh module identity after bundling`, async () => {
    const url = origin + '/assets/' + name + '-A_5-xy89.js';
    const error = failure(url);
    const load = fixture.retry<string>(name, () => Promise.reject(error));
    await expect(load()).rejects.toBe(error);
    const request = load();
    expect(load()).toBe(request);
    expect(await request).toBe(url + '#retry-1');
  });
}

test('the runtime directory is never emitted as a TypeScript asset', () => {
  expect(fixture.files.filter((file) => file.endsWith('.ts'))).toEqual([]);
});

test('retry accepts only the expected hashed sibling', async () => {
  const file = 'table-figures-A_5-xy89.js';
  for (const url of [
    'https://other.test/assets/' + file,
    origin + '/other/' + file,
    origin + '/assets/' + file + '?v=1',
    origin + '/assets/language-menu-A_5-xy89.js',
    origin + '/assets/table-figures-short.js',
  ]) {
    const error = failure(url);
    const load = fixture.retry('table-figures', () => Promise.reject(error));
    await expect(load()).rejects.toBe(error);
    await expect(load()).rejects.toBe(error);
  }
});
