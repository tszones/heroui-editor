import { describe, expect, test } from 'bun:test';
import {
  $createParagraphNode,
  $getRoot,
  $getSelection,
  $isRangeSelection,
} from 'lexical';
import { demandStore } from '../src/demand-store.ts';
import {
  loadWriting,
  registerWritingOnDemand,
} from '../src/writing-on-demand.tsx';
import { fullEditor } from './reader-editor.ts';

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
