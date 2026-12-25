import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { HeadingNode } from '@lexical/rich-text';
import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  createEditor,
  KEY_DOWN_COMMAND,
  FORMAT_TEXT_COMMAND,
  REDO_COMMAND,
} from 'lexical';
import { isBlockMenuKey } from '../src/block-keys.ts';
import { blockShortcutLabel } from '../src/block-shortcut-label.ts';
import { registerBlockShortcuts } from '../src/block-shortcuts.ts';
import { parseShortcut, type Shortcut } from '../src/command-check.ts';
import { matchesShortcut } from '../src/command-shortcuts.ts';
import { watchEarlyTyping } from '../src/early-typing.ts';
import { defaultEditorMessages } from '../src/editor-messages.tsx';
import { isAltShift, letterOf } from '../src/key-letter.ts';
import { isShortcut, type ShortcutId } from '../src/shortcuts.tsx';
import { registerTextShortcuts } from '../src/text-shortcuts.ts';

const original = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
const system = (platform: string) =>
  Object.defineProperty(globalThis, 'navigator', {
    value: { platform },
    configurable: true,
  });
beforeEach(() => system('Win32'));
afterEach(() => {
  if (original) Object.defineProperty(globalThis, 'navigator', original);
});

/** What the browser says about a key: the character, and the place on the board. */
const press = (key: string, code: string, held = '') =>
  ({
    key,
    code,
    ctrlKey: held.includes('c'),
    shiftKey: held.includes('s'),
    altKey: held.includes('a'),
    metaKey: held.includes('m'),
    preventDefault() {},
  }) as KeyboardEvent;

describe('shortcuts', () => {
  const arabic: [ShortcutId, string, string, string][] = [
    ['bold', 'لا', 'KeyB', 'c'],
    ['italic', 'ه', 'KeyI', 'c'],
    ['underline', 'ع', 'KeyU', 'c'],
    ['code', 'ث', 'KeyE', 'c'],
    ['link', 'ن', 'KeyK', 'c'],
    ['find', 'ب', 'KeyF', 'c'],
    ['strikethrough', 'ٍ', 'KeyS', 'cs'],
    ['undo', 'ئ', 'KeyZ', 'c'],
    ['redo', '~', 'KeyZ', 'cs'],
  ];
  test.each(arabic)('%s works on an Arabic keyboard', (id, key, code, held) => {
    expect(isShortcut(id, press(key, code, held))).toBe(true);
  });

  test('follow the letter where a keyboard has Latin ones', () => {
    // French: Z is where W is, and the other way round.
    expect(isShortcut('undo', press('z', 'KeyW', 'c'))).toBe(true);
    expect(isShortcut('undo', press('w', 'KeyZ', 'c'))).toBe(false);
    // Dvorak has a sign in the place of Z.
    expect(letterOf(press(';', 'KeyZ'))).toBe(';');
    expect(letterOf(press('B', 'KeyB'))).toBe('b');
    expect(letterOf(press('и', 'KeyB'))).toBe('b');
    expect(letterOf({ key: 'x' })).toBe('x');
  });

  test('with Alt and Shift go by the letter too', () => {
    expect(isAltShift(press('F', 'KeyF', 'as'), 'f')).toBe(true);
    for (const signal of [{ isComposing: true }, { keyCode: 229 }]) {
      const event = { ...press('中', 'KeyF', 'as'), ...signal };
      expect(isAltShift(event, 'f')).toBe(false);
    }
    expect(isAltShift(press('F', 'KeyY', 'as'), 'f')).toBe(true);
    expect(isAltShift(press('U', 'KeyF', 'as'), 'f')).toBe(false);
    expect(isAltShift(press('Ï', 'KeyF', 'as'), 'f')).toBe(true);
    // Arabic has a bracket there.
    expect(isAltShift(press('[', 'KeyF', 'as'), 'f')).toBe(true);
    // Control and Alt together are AltGr on some systems.
    expect(isAltShift(press('Ï', 'KeyF', 'asc'), 'f')).toBe(false);
  });

  test('of the app work on every keyboard', () => {
    const matches = (source: string, event: KeyboardEvent) =>
      matchesShortcut(parseShortcut(source) as Shortcut, event, false);
    expect(matches('Mod+J', press('ت', 'KeyJ', 'c'))).toBe(true);
    expect(matches('Mod+Shift+Q', press('Q', 'KeyA', 'cs'))).toBe(true);
    expect(matches('Mod+Shift+A', press('Q', 'KeyA', 'cs'))).toBe(false);
    expect(matches('Mod+Shift+7', press('/', 'Digit7', 'cs'))).toBe(true);
    expect(matches('Mod+7', press('è', 'Digit7', 'c'))).toBe(true);
  });
});

test('Control and the slash open the block menu, also above the 7', () => {
  expect(isBlockMenuKey(press('/', 'Slash', 'c'))).toBe(true);
  expect(isBlockMenuKey(press('/', 'NumpadDivide', 'c'))).toBe(true);
  // German and Spanish, French, Brazilian, Arabic.
  expect(isBlockMenuKey(press('/', 'Digit7', 'cs'))).toBe(true);
  expect(isBlockMenuKey(press('/', 'Period', 'cs'))).toBe(true);
  expect(isBlockMenuKey(press('/', 'IntlRo', 'c'))).toBe(true);
  expect(isBlockMenuKey(press('ظ', 'Slash', 'c'))).toBe(true);
  // The minus makes the page smaller, and the question mark may be the app's.
  expect(isBlockMenuKey(press('-', 'Slash', 'c'))).toBe(false);
  expect(isBlockMenuKey(press('?', 'Slash', 'cs'))).toBe(false);
});

describe('headings', () => {
  const type = (event: KeyboardEvent) => {
    const editor = createEditor({
      nodes: [HeadingNode],
      onError: (e) => {
        throw e;
      },
    });
    registerBlockShortcuts(editor);
    editor.update(
      () => {
        const text = $createTextNode('word');
        $getRoot().append($createParagraphNode().append(text));
        text.select();
      },
      { discrete: true }
    );
    editor.update(() => editor.dispatchCommand(KEY_DOWN_COMMAND, event), {
      discrete: true,
    });
    return editor.read(() => {
      const block = $getRoot().getFirstChildOrThrow();
      return 'getTag' in block
        ? Reflect.apply(block.getTag as () => string, block, [])
        : block.getType();
    });
  };

  test('take Control Alt and Control Shift', () => {
    expect(type(press('2', 'Digit2', 'ca'))).toBe('h2');
    expect(type(press('@', 'Digit2', 'cs'))).toBe('h2');
    expect(type(press('2', 'Digit2', 'cs'))).toBe('h2');
    expect(type(press('2', 'Digit2', 'c'))).toBe('paragraph');
    expect(type(press('2', 'Digit2', 'cas'))).toBe('paragraph');
  });

  test('a character typed with AltGr stays a character', () => {
    // As Chrome says it, and as older browsers do.
    expect(type(press('²', 'Digit2'))).toBe('paragraph');
    const old = Object.assign(press('²', 'Digit2', 'ca'), {
      getModifierState: (name: string) => name === 'AltGraph',
    });
    expect(type(old)).toBe('paragraph');
  });

  test('leave the screenshot keys of a Mac alone', () => {
    system('MacIntel');
    expect(type(press('#', 'Digit3', 'ms'))).toBe('paragraph');
    expect(type(press('£', 'Digit3', 'ma'))).toBe('h3');
  });

  test('the menu names keys that these keyboards can press', () => {
    const label = (locale: string, apple = false) =>
      blockShortcutLabel('h2', apple, defaultEditorMessages.keys, locale);
    expect(label('en-US')).toBe('Ctrl+Alt+2');
    expect(label('ko')).toBe('Ctrl+Alt+2');
    for (const locale of ['de', 'de-AT', 'fr', 'es-MX', 'pt-BR'])
      expect(label(locale)).toBe('Ctrl+Shift+2');
    expect(label('de', true)).toBe('⌘⌥2');
  });
});

test('Chinese keyboard positions work after composition, never during candidate selection', () => {
  const editor = createEditor();
  registerTextShortcuts(editor);
  watchEarlyTyping(editor, {}).finish();
  const seen: string[] = [];
  editor.registerCommand(
    FORMAT_TEXT_COMMAND,
    (format) => {
      seen.push(format);
      return true;
    },
    0
  );
  for (const key of ['B', 'I', 'U', 'E', 'S']) {
    const event = press('Process', 'Key' + key, key === 'S' ? 'cs' : 'c');
    for (const signal of [{ isComposing: true }, { keyCode: 229 }]) {
      const count = seen.length;
      editor.dispatchCommand(KEY_DOWN_COMMAND, {
        ...event,
        ...signal,
        preventDefault() {
          throw new Error('IME key prevented');
        },
      });
      expect(seen).toHaveLength(count);
    }
    expect(
      editor.dispatchCommand(
        KEY_DOWN_COMMAND,
        press('中', 'Key' + key, key === 'S' ? 'cs' : 'c')
      )
    ).toBe(true);
  }
  expect(seen).toEqual([
    'bold',
    'italic',
    'underline',
    'code',
    'strikethrough',
  ]);
});

test('Redo on an Arabic keyboard reaches the history', () => {
  const editor = createEditor();
  let redone = 0;
  registerTextShortcuts(editor);
  const redo = () => {
    redone += 1;
    return true;
  };
  editor.registerCommand(REDO_COMMAND, redo, 0);
  // Shift and Z type a sign there.
  editor.dispatchCommand(KEY_DOWN_COMMAND, press('~', 'KeyZ', 'cs'));
  expect(redone).toBe(1);
});
