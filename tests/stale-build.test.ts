import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { claimReload } from '../site/lib/stale-build.ts';

function memory(): Storage {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
  } as Storage;
}

test('a missing page file reloads once, then stops', () => {
  const storage = memory();
  expect(claimReload(storage, 100_000)).toBe(true);
  expect(claimReload(storage, 101_500)).toBe(false);
});

test('a later deploy may reload the same tab again', () => {
  const storage = memory();
  claimReload(storage, 100_000);
  expect(claimReload(storage, 200_000)).toBe(true);
});

test('without storage the tab never reloads by itself', () => {
  const blocked: Storage = {
    ...memory(),
    getItem: () => {
      throw new Error('blocked');
    },
  };
  expect(claimReload(blocked)).toBe(false);
});

test('the page retries when its own files are not up yet', () => {
  const html = readFileSync(
    new URL('../site/index.html', import.meta.url),
    'utf8'
  );
  const script = html.match(
    /<script>\s*\/\/ A visit in the middle[\s\S]*?<\/script>/
  )?.[0];
  if (!script) throw new Error('Missing the retry script');
  const run = (storage: Storage, readyState: string, src: string) => {
    let listener = (_: { target: { src: string } }) => {};
    let reloads = 0;
    runInNewContext(script.replace(/<\/?script>/g, ''), {
      addEventListener: (_: string, next: typeof listener) => {
        listener = next;
      },
      document: { readyState },
      sessionStorage: storage,
      location: { reload: () => reloads++ },
      setTimeout: (next: () => void) => next(),
    });
    listener({ target: { src } });
    return reloads;
  };
  const storage = memory();
  expect(run(storage, 'interactive', 'https://x.test/assets/a.js')).toBe(1);
  expect(run(storage, 'interactive', 'https://x.test/assets/a.js')).toBe(1);
  expect(run(storage, 'complete', 'https://x.test/assets/a.js')).toBe(0);
  expect(run(storage, 'interactive', 'https://x.test/icon.png')).toBe(0);
  storage.setItem('heroui-editor-first-miss', String(Date.now() - 90_000));
  expect(run(storage, 'interactive', 'https://x.test/assets/a.js')).toBe(0);
});
