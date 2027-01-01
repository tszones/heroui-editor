import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { claimReload, loadPart, watchTyping } from '../site/lib/stale-build.ts';

function memory(): Storage {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
  } as Storage;
}

test('a page reloads once, then stops', () => {
  const storage = memory();
  expect(claimReload(storage, 100_000)).toBe(true);
  expect(claimReload(storage, 101_500)).toBe(false);
  expect(claimReload(storage, 159_000)).toBe(false);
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

/** Opens a part of the site whose file is missing. */
function openMissing(mayReload: boolean, available = true) {
  const steps: string[] = [];
  const result = loadPart(() => Promise.reject(new Error('missing')), {
    mayReload: () => mayReload,
    waitForFile: async () => {
      steps.push('wait');
      return available;
    },
    reload: () => void steps.push('reload'),
  });
  return { result, steps };
}

test('a missing part waits for its file, then reloads without an error', async () => {
  const { result, steps } = openMissing(true);
  const state = await Promise.race([
    result.then(
      () => 'opened',
      () => 'failed'
    ),
    Bun.sleep(20).then(() => 'still loading'),
  ]);
  expect(state).toBe('still loading');
  expect(steps).toEqual(['wait', 'reload']);
});

test('a shared script that stays missing reaches the error boundary without a reload', async () => {
  const { result, steps } = openMissing(true, false);
  await expect(result).rejects.toThrow('missing');
  expect(steps).toEqual(['wait']);
});

test('after that reload, or once somebody typed, the message is shown', async () => {
  const { result, steps } = openMissing(false);
  await expect(result).rejects.toThrow('missing');
  // The file is still asked for again: Safari needs that for the button to work.
  expect(steps).toEqual(['wait']);
});

test('typing marks the page as not to be reloaded', async () => {
  const target = new EventTarget();
  watchTyping(target);
  target.dispatchEvent(new Event('beforeinput'));
  const reloads: string[] = [];
  const result = loadPart(() => Promise.reject(new Error('missing')), {
    mayReload: () => true,
    waitForFile: async () => true,
    reload: () => void reloads.push('reload'),
  });
  await expect(result).rejects.toThrow('missing');
  expect(reloads).toEqual([]);
});

type FileError = { target: { src: string } };
type FakeElement = { textContent: string; children: unknown[] };

/** Runs the script of `index.html` in a tab where some files are missing. */
async function firstLoad(options: {
  storage: Storage;
  src: string;
  /** How many times the file is asked for before it is there. */
  misses?: number;
  started?: boolean;
  pathname?: string;
}) {
  const html = readFileSync(
    new URL('../site/index.html', import.meta.url),
    'utf8'
  );
  const script = html.match(
    /<script>\s*\/\/ A visit in the middle([\s\S]*?)<\/script>/
  )?.[1];
  if (!script) throw new Error('Missing the retry script');
  let listener = (_: FileError) => {};
  let requests = 0;
  let reloads = 0;
  const notices: FakeElement[] = [];
  const element = (): FakeElement & Record<string, unknown> => {
    const made = {
      textContent: '',
      children: [] as unknown[],
      style: {},
      setAttribute: () => undefined,
      append: (...children: unknown[]) => made.children.push(...children),
    };
    return made;
  };
  runInNewContext(`//${script}`, {
    addEventListener: (_: string, next: typeof listener) => {
      listener = next;
    },
    document: {
      createElement: element,
      querySelector: () => (options.started ? {} : null),
      body: { append: (box: FakeElement) => notices.push(box) },
    },
    fetch: async () => ({ ok: ++requests > (options.misses ?? 0) }),
    sessionStorage: options.storage,
    location: {
      pathname: options.pathname ?? '/playground',
      reload: () => reloads++,
    },
    setTimeout: (next: () => void) => setTimeout(next),
  });
  listener({ target: { src: options.src } });
  listener({ target: { src: options.src } });
  await Bun.sleep(40);
  return { reloads, requests, notice: notices.map((box) => box.children[0]) };
}

const src = 'https://x.test/assets/a.js';

test('a first visit waits for its files and loads the page once more', async () => {
  const visit = await firstLoad({ storage: memory(), src, misses: 2 });
  expect(visit).toEqual({ reloads: 1, requests: 3, notice: [] });
});

test('a first visit whose files never come says so and does not reload', async () => {
  const visit = await firstLoad({ storage: memory(), src, misses: 99 });
  expect(visit.reloads).toBe(0);
  expect(visit.notice).toEqual(['This page did not finish loading.']);
  const chinese = await firstLoad({
    storage: memory(),
    src,
    misses: 99,
    pathname: '/zh-CN/components',
  });
  expect(chinese.notice).toEqual(['页面没有加载完整。']);
});

test('a second failure right after the reload shows the message', async () => {
  const storage = memory();
  expect((await firstLoad({ storage, src })).reloads).toBe(1);
  const second = await firstLoad({ storage, src });
  expect(second.reloads).toBe(0);
  expect(second.notice).toHaveLength(1);
});

test('images and files of the running app are left alone', async () => {
  const storage = memory();
  const icon = 'https://x.test/assets/icon.png';
  expect((await firstLoad({ storage, src: icon })).requests).toBe(0);
  expect((await firstLoad({ storage, src, started: true })).requests).toBe(0);
});
