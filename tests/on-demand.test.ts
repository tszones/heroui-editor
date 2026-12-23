import { afterEach, beforeEach, describe, expect, spyOn, test } from 'bun:test';
import {
  $createParagraphNode,
  $getRoot,
  $getSelection,
  $isRangeSelection,
} from 'lexical';
import { demandStore, preloadEditor } from '../src/demand-store.ts';
import {
  loadWriting,
  registerWritingOnDemand,
} from '../src/writing-on-demand.tsx';
import { fullEditor } from './reader-editor.ts';

/** Stands in for the page a browser gives, where a retry asks for one file. */
function givePage() {
  const page = {
    document: { scripts: [] },
    location: { href: '/', origin: '/' },
  };
  const known = Object.keys(page).map(
    (name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)] as const
  );
  for (const [name, value] of Object.entries(page))
    Object.defineProperty(globalThis, name, { value, configurable: true });
  const request = spyOn(globalThis, 'fetch');
  request.mockImplementation((async () => new Response()) as never);
  const leave = () => {
    request.mockRestore();
    for (const [name, before] of known)
      if (before) Object.defineProperty(globalThis, name, before);
      else Reflect.deleteProperty(globalThis, name);
  };
  return { request, leave };
}

describe('a part that could not be downloaded', () => {
  let page: ReturnType<typeof givePage>;
  beforeEach(() => {
    page = givePage();
  });
  afterEach(() => page.leave());

  test('says so when the download fails, and tries again when asked', async () => {
    let offline = true;
    const store = demandStore(async () => {
      if (offline) throw new Error('offline');
      return 'part';
    });
    await store.start();
    expect(store.read()).toEqual({ status: 'failed' });
    offline = false;
    // A pointer passing by must not take the notice away.
    store.warm();
    expect(store.read()).toEqual({ status: 'failed' });
    await store.start();
    expect(store.read()).toEqual({ module: 'part' });
  });

  test('is not asked for while offline, so it can still come later', async () => {
    let downloads = 0;
    const store = demandStore(async () => ++downloads);
    const known = Object.getOwnPropertyDescriptor(navigator, 'onLine');
    const setOnline = (value: boolean) =>
      Object.defineProperty(navigator, 'onLine', { value, configurable: true });
    try {
      setOnline(false);
      await store.start();
      expect(store.read()).toEqual({ status: 'failed' });
      expect(downloads).toBe(0);
      setOnline(true);
      await store.start();
      expect(store.read()).toEqual({ module: 1 });
    } finally {
      if (known) Object.defineProperty(navigator, 'onLine', known);
      else Reflect.deleteProperty(navigator, 'onLine');
    }
  });

  test('tries again only once a request gets through', async () => {
    const steps: string[] = [];
    const store = demandStore(async () => {
      steps.push('download');
      if (steps.length === 1) throw new Error('broke off');
      return 'part';
    });
    await store.start();
    page.request.mockImplementationOnce((async () => {
      steps.push('nothing gets through');
      throw new TypeError('Failed to fetch');
    }) as never);
    await store.start();
    expect(steps).toEqual(['download', 'nothing gets through', 'download']);
    expect(store.read()).toEqual({ module: 'part' });
  });
});

describe('a part that loads on demand', () => {
  test('is downloaded once, however many places ask', async () => {
    let downloads = 0;
    const store = demandStore(async () => ({ id: ++downloads }));
    const seen: unknown[] = [];
    store.listen(() => seen.push(store.read()));
    expect(downloads).toBe(0);
    await Promise.all([store.start(), store.start()]);
    await store.start();
    expect(downloads).toBe(1);
    expect(seen).toEqual([{ module: { id: 1 } }]);
  });

  test('can be asked for ahead of time, all at once', async () => {
    const early = demandStore(async () => 'early');
    const broken = demandStore(async () => {
      throw new Error('gone');
    });
    await preloadEditor();
    expect(early.read()).toEqual({ module: 'early' });
    expect(broken.read()).toEqual({ status: 'failed' });
  });

  test('never goes through React.lazy, which takes the editor down', async () => {
    const src = `${import.meta.dir}/../src`;
    const found: string[] = [];
    for await (const file of new Bun.Glob('**/*.tsx').scan(src))
      if (/\blazy\(/.test(await Bun.file(`${src}/${file}`).text()))
        found.push(file);
    expect(found).toEqual([]);
  });

  test('never starts while a page renders on the server', () => {
    let downloads = 0;
    const store = demandStore(async () => ++downloads);
    expect(store.readOnServer()).toEqual({ status: 'loading' });
    expect(downloads).toBe(0);
  });
});

test('Markdown typing works once code puts a caret in the text', async () => {
  const editor = fullEditor();
  const stop = registerWritingOnDemand(editor);
  const type = async (text: string) => {
    editor.update(
      () => {
        const selection = $getSelection();
        if ($isRangeSelection(selection)) selection.insertText(text);
      },
      { discrete: true }
    );
    await Bun.sleep(0);
  };
  editor.update(
    () => $getRoot().clear().append($createParagraphNode()).selectEnd(),
    { discrete: true }
  );
  await loadWriting();
  await type('#');
  await type(' ');
  editor.read(() =>
    expect($getRoot().getFirstChildOrThrow().getType()).toBe('heading')
  );
  stop();
});
