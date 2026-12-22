import { afterEach, expect, test } from 'bun:test';
import type { ComponentType } from 'react';
import { renderToString } from 'react-dom/server';
import { templateIds } from '../site/lib/template-groups.ts';

const NativeDate = Date;
const nativeRandom = Math.random;
const paragraph = {
  root: {
    type: 'root',
    version: 1,
    children: [
      {
        type: 'paragraph',
        version: 1,
        children: [{ type: 'text', version: 1, text: 'Opens at once.' }],
      },
    ],
  },
};
const original = {
  from: 'Aiko',
  address: 'aiko@example.com',
  subject: 'Order 4182',
  date: '2026-12-21T09:30:00Z',
  text: 'One cable is missing.',
};
/** Enough for every template; each takes what it knows. */
const props = {
  original,
  author: { author: 'Mina' },
  comments: [
    { id: 'a', author: 'Mina', createdAt: original.date, document: paragraph },
  ],
  releases: [
    {
      id: '2-4-0',
      version: '2.4.0',
      date: '2026-12-01',
      title: 'Faster',
      document: paragraph,
    },
  ],
  onSend() {},
  onSave() {},
  onCreate() {},
  onPublish() {},
};

/** What a page built ahead of time cannot know. New Next.js apps refuse it. */
function blockClock() {
  const refuse = () => {
    throw new Error('read the clock or a random number while rendering');
  };
  globalThis.Date = new Proxy(NativeDate, {
    construct: (target, args) =>
      args.length > 0 ? Reflect.construct(target, args) : refuse(),
    get: (target, key) => (key === 'now' ? refuse : Reflect.get(target, key)),
  });
  Math.random = refuse;
}

afterEach(() => {
  globalThis.Date = NativeDate;
  Math.random = nativeRandom;
});

for (const id of [...templateIds, 'changelog-editor'])
  test(`${id} renders into a page that is built ahead of time`, async () => {
    const all: Record<string, ComponentType<typeof props>> = await import(
      `../site/registry/${id}.tsx`
    );
    const name = Object.keys(all).find(
      (key) => key.toLowerCase() === id.replaceAll('-', '')
    );
    if (!name) throw new Error(`${id} exports no component of its own name`);
    const Template = all[name];
    blockClock();
    expect(renderToString(<Template {...props} />).length).toBeGreaterThan(200);
  });
