import { afterEach, beforeEach, expect, test } from 'bun:test';
import { onSearchShortcut } from '../site/lib/search-shortcut.ts';

class Element {
  readonly ownerDocument = { body: {} };
  focused = false;
  focus() { this.focused = true; }
  constructor(
    readonly isContentEditable = false,
    private readonly shown = true,
    private readonly covered = false
  ) {}
  checkVisibility = () => this.shown;
  closest = () => (this.covered ? this : null);
}

const globals = ['window', 'HTMLElement', 'navigator'] as const;
const originals = globals.map((name) =>
  Object.getOwnPropertyDescriptor(globalThis, name)
);
const define = (name: string, value: unknown) =>
  Object.defineProperty(globalThis, name, { value, configurable: true });

beforeEach(() => {
  define('window', new EventTarget());
  define('HTMLElement', Element);
  define('navigator', { platform: 'Win32' });
});
afterEach(() => {
  for (const [index, name] of globals.entries()) {
    const original = originals[index];
    if (original) Object.defineProperty(globalThis, name, original);
    else Reflect.deleteProperty(globalThis, name);
  }
});

function press(keys: object, target?: object) {
  const event = new Event('keydown', { cancelable: true });
  const own = { key: 'k', metaKey: false, ctrlKey: false, ...keys };
  for (const [name, value] of Object.entries({ ...own, target }))
    Object.defineProperty(event, name, { value });
  window.dispatchEvent(event);
  return event.defaultPrevented;
}

function listen(...buttons: Element[]) {
  const opened: number[] = [];
  const stops = buttons.map((button, index) => {
    const attach = onSearchShortcut(() => opened.push(index));
    return Reflect.apply(attach, null, [button]) as () => void;
  });
  return { opened, stops };
}

test('Control K opens the search through the button on screen', () => {
  const { opened, stops } = listen(new Element(false, false), new Element());
  expect(press({ ctrlKey: true })).toBe(true);
  expect(opened).toEqual([1]);
  for (const stop of stops) stop();
  expect(press({ ctrlKey: true })).toBe(false);
  expect(opened).toEqual([1]);
});

test('Macs use Command, where Control K belongs to the text field', () => {
  define('navigator', { platform: 'MacIntel' });
  const { opened } = listen(new Element());
  expect(press({ ctrlKey: true })).toBe(false);
  expect(press({ metaKey: true })).toBe(true);
  expect(opened).toEqual([0]);
});

test('only an unfocused document needs the search button as a return target', () => {
  const button = new Element();
  listen(button);
  press({ ctrlKey: true }, new Element());
  expect(button.focused).toBe(false);
  press({ ctrlKey: true }, button.ownerDocument.body);
  expect(button.focused).toBe(true);
});

test('composition and other form fields keep their own keys', () => {
  const { opened } = listen(new Element());
  expect(press({ ctrlKey: true, isComposing: true })).toBe(false);
  expect(press({ ctrlKey: true, keyCode: 229 })).toBe(false);
  for (const tagName of ['INPUT', 'TEXTAREA', 'SELECT']) {
    const field = Object.assign(new Element(), { tagName });
    expect(press({ ctrlKey: true }, field)).toBe(false);
  }
  expect(opened).toEqual([]);
});

test('an editor keeps the keys, and an open dialog is not covered', () => {
  const { opened } = listen(new Element(false, true, true));
  expect(press({ ctrlKey: true }, new Element(true))).toBe(false);
  expect(press({ ctrlKey: true, shiftKey: true })).toBe(false);
  expect(press({ ctrlKey: true })).toBe(true);
  expect(opened).toEqual([]);
});
