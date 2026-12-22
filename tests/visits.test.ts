import { afterEach, expect, test } from 'bun:test';
import {
  cleanVisit,
  countError,
  countTyping,
  countVisit,
  isCounted,
  isVisitor,
  linkAction,
  readStatsChoice,
  subscribeCounted,
} from '../site/lib/visits.ts';

const site = 'https://heroui-editor.tszones.com';
/** Stands in for a browser value with only the parts a test needs. */
const fake = <T>(parts: unknown) => parts as T;
const page = fake<Record<string, unknown>>(globalThis);
const before = {
  localStorage: page.localStorage,
  location: page.location,
  window: page.window,
};

afterEach(() => {
  page.localStorage = before.localStorage;
  page.location = before.location;
  page.window = before.window;
});

function storage(broken = false) {
  const values = new Map<string, string>();
  const use = <T>(run: () => T) => {
    if (broken) throw new Error('blocked');
    return run();
  };
  page.localStorage = {
    getItem: (key: string) => use(() => values.get(key) ?? null),
    setItem: (key: string, value: string) => use(() => values.set(key, value)),
    removeItem: (key: string) => use(() => values.delete(key)),
  };
  return values;
}

test('an address is sent without what someone set, searched or opened', () => {
  const sent = cleanVisit('event', {
    url: `${site}/playground?config=eyJ0&utm_source=news#token=abc`,
    referrer: 'https://news.example.test/item?id=7&user=ann#top',
  });
  expect(sent).toEqual({
    url: `${site}/playground?utm_source=news`,
    referrer: 'https://news.example.test/item',
  });
});

test('a new setting in the address is not another opened page', () => {
  const open = (url: string) => cleanVisit('event', { url: site + url });
  expect(open('/themes')).not.toBeNull();
  expect(open('/themes?config=a')).toBeNull();
  expect(open('/themes?config=b#c')).toBeNull();
  expect(open('/docs/editor')).not.toBeNull();
  expect(open('/themes')).not.toBeNull();
});

test('an action belongs to the page on screen, also after going back', () => {
  page.location = { href: `${site}/themes?config=b#c` };
  expect(
    cleanVisit('event', { name: 'copy-code', url: `${site}/docs/editor` })
  ).toMatchObject({ name: 'copy-code', url: `${site}/themes` });
});

test('an action before the script loads is sent once with the first page', () => {
  const sent: string[] = [];
  page.window = {};
  countVisit('open-github');
  page.window = { umami: { track: (name: string) => sent.push(name) } };
  cleanVisit('event', { url: `${site}/pricing` });
  cleanVisit('event', { url: `${site}/docs/editor` });
  countVisit('copy-install');
  expect(sent).toEqual(['open-github', 'copy-install']);
});

test('a blocked script never fails or fills the page', () => {
  page.window = {};
  for (let turn = 0; turn < 50; turn++) countVisit('copy-code');
  const sent: string[] = [];
  page.window = { umami: { track: (name: string) => sent.push(name) } };
  cleanVisit('event', { url: `${site}/blocks` });
  expect(sent.length).toBeLessThan(10);
});

test('local copies, previews and automated browsers are not visitors', () => {
  const chrome = { userAgent: 'Mozilla/5.0 Chrome/140', webdriver: false };
  const host = 'heroui-editor.tszones.com';
  expect(isVisitor(host, chrome)).toBe(true);
  expect(isVisitor('localhost', chrome)).toBe(false);
  expect(isVisitor('heroui-editor.example.workers.dev', chrome)).toBe(false);
  expect(isVisitor(host, { ...chrome, webdriver: true })).toBe(false);
  expect(
    isVisitor(host, { userAgent: 'HeadlessChrome/140', webdriver: false })
  ).toBe(false);
});

test('one address leaves a browser out and another brings it back', () => {
  const values = storage();
  let changes = 0;
  const stop = subscribeCounted(() => {
    changes += 1;
  });
  expect(isCounted()).toBe(true);
  expect(readStatsChoice(`${site}/?stats=off`, '/privacy')).toBe(
    '/privacy#legal-analytics'
  );
  expect(values.get('umami.disabled')).toBe('1');
  expect(isCounted()).toBe(false);
  expect(readStatsChoice(`${site}/zh-CN?stats=on`, '/zh-CN/privacy')).toBe(
    '/zh-CN/privacy#legal-analytics'
  );
  expect(isCounted()).toBe(true);
  expect(changes).toBe(2);
  expect(readStatsChoice(`${site}/?stats=maybe`, '/privacy')).toBeNull();
  expect(readStatsChoice(`${site}/pricing`, '/privacy')).toBeNull();
  stop();
});

test('blocked storage leaves the choice as it was', () => {
  storage(true);
  expect(readStatsChoice(`${site}/?stats=off`, '/privacy')).not.toBeNull();
  expect(isCounted()).toBe(true);
});

test('typing counts once, by hand and only in an editor', () => {
  const sent: string[] = [];
  page.window = { umami: { track: (name: string) => sent.push(name) } };
  const listeners = new Set<(event: InputEvent) => void>();
  countTyping(
    fake<Document>({
      addEventListener: (_: string, run: (event: InputEvent) => void) =>
        listeners.add(run),
      removeEventListener: (_: string, run: (event: InputEvent) => void) =>
        listeners.delete(run),
    }),
    'try-editor'
  );
  const type = (inputType: string, isTrusted = true, editor = true) => {
    const target = { isContentEditable: editor };
    const event = { inputType, isTrusted, target };
    for (const run of listeners) run(fake<InputEvent>(event));
  };
  type('insertText', false);
  type('insertText', true, false);
  type('deleteContentBackward');
  expect(sent).toEqual([]);
  type('insertText');
  type('insertText');
  expect(sent).toEqual(['try-editor']);
});

test('only links to our own repository, package and trial count', () => {
  const action = (address: string) => linkAction(new URL(address));
  expect(action('https://github.com/tszones/heroui-editor')).toBe(
    'open-github'
  );
  expect(action('https://github.com/facebook/lexical')).toBeNull();
  expect(action('https://www.npmjs.com/package/heroui-editor')).toBe(
    'open-npm'
  );
  expect(action(`${site}/zh-CN/try`)).toBe('try-pro');
  expect(action(`${site}/try?page=launch`)).toBe('try-pro');
  expect(action(`${site}/pricing`)).toBeNull();
});

test('an error counts once, and only when our own code failed', () => {
  const sent: string[] = [];
  let listening = true;
  page.location = { origin: site };
  page.window = {
    removeEventListener: () => {
      listening = false;
    },
    umami: { track: (name: string) => sent.push(name) },
  };
  const fail = (filename: string) =>
    countError(fake<ErrorEvent>({ filename, message: 'private words' }));
  fail('chrome-extension://abc/content.js');
  fail(`${site}/pricing`);
  fail('');
  expect(sent).toEqual([]);
  expect(listening).toBe(true);
  fail(`${site}/assets/index-abc.js`);
  expect(sent).toEqual(['page-error']);
  expect(listening).toBe(false);
});
