import { describe, expect, test } from 'bun:test';
import { createEditor } from 'lexical';
import { CalendarDays } from 'lucide-react';
import { builtInItems } from '../src/built-in-types.ts';
import {
  parseShortcut,
  type Shortcut,
  shortcutId,
} from '../src/command-check.ts';
import { matchesShortcut, shortcutLabel } from '../src/command-shortcuts.ts';
import {
  type CommandOptions,
  defineCommand,
  defineTrigger,
  type TriggerOptions,
} from '../src/define-command.ts';
import { triggerMenu } from '../src/defined-trigger-menu.tsx';
import { insertActions } from '../src/insert-actions.ts';
import { localizedText } from '../src/localized-text.ts';
import { slashItems } from '../src/slash-menu-items.ts';

const base: CommandOptions = {
  id: 'today',
  label: 'Today',
  icon: CalendarDays,
  run: () => {},
};
const press = (init: Partial<KeyboardEvent>) =>
  ({
    altKey: false,
    code: '',
    ctrlKey: false,
    key: '',
    metaKey: false,
    shiftKey: false,
    ...init,
  }) as KeyboardEvent;
const keys = (source: string) => parseShortcut(source) as Shortcut;

describe('shortcuts', () => {
  test('are shown the way the system writes them', () => {
    expect(shortcutLabel('Mod+Shift+L', true)).toBe('⌘⇧L');
    expect(shortcutLabel('Mod+Shift+L', false)).toBe('Ctrl+Shift+L');
    expect(shortcutLabel('Alt+ArrowUp', false)).toBe('Alt+↑');
  });

  test('follow the keyboard layout, and the key where Option changes it', () => {
    const save = keys('Mod+J');
    expect(
      matchesShortcut(save, press({ ctrlKey: true, key: 'j' }), false)
    ).toBe(true);
    expect(
      matchesShortcut(save, press({ metaKey: true, key: 'j' }), true)
    ).toBe(true);
    expect(
      matchesShortcut(save, press({ metaKey: true, key: 'j' }), false)
    ).toBe(false);
    const option = press({ altKey: true, key: '®', code: 'KeyR' });
    expect(matchesShortcut(keys('Alt+R'), option, true)).toBe(true);
  });

  test('typing with AltGr is not a shortcut', () => {
    const at = press({
      ctrlKey: true,
      altKey: true,
      key: '@',
      code: 'KeyQ',
      getModifierState: (name: string) => name === 'AltGraph',
    });
    expect(matchesShortcut(keys('Mod+Alt+Q'), at, false)).toBe(false);
  });

  test('have one spelling whatever the order', () => {
    expect(shortcutId(keys('Shift+Mod+l'))).toBe(
      shortcutId(keys('Mod+Shift+L'))
    );
    expect(parseShortcut('Shift+L')).toBeNull();
    expect(parseShortcut('Mod+')).toBeNull();
  });
});

describe('the menu of a trigger', () => {
  const user = { title: 'Ann', run: () => {} };
  const editor = createEditor();
  const search = { query: 'a', signal: AbortSignal.timeout(1000), editor };
  const menuOf = (more: Partial<TriggerOptions>) =>
    triggerMenu(
      editor,
      defineTrigger({
        trigger: '#',
        label: 'People',
        items: () => [user],
        ...more,
      }),
      (text) => localizedText(text, 'en')
    );

  test('a row of your own gets the item that was offered', async () => {
    const menu = menuOf({
      renderItem: ({ item, query, isActive }) =>
        item === user && `${item.title} ${query} ${isActive}`,
    });
    const [item] = await menu.items(search);
    expect(menu.renderItem?.({ ...search, item, active: true })).toBe(
      'Ann a true'
    );
  });

  test('the empty text can have languages', () => {
    const empty = { en: 'Nobody', 'zh-CN': '没有人' };
    expect(menuOf({ emptyContent: empty }).emptyContent).toBe('Nobody');
    expect(menuOf({}).emptyContent).toBeUndefined();
    expect(menuOf({}).renderItem).toBeUndefined();
  });
});

describe('mistakes are explained', () => {
  const said = (options: object) => {
    try {
      defineCommand({ ...base, ...options } as CommandOptions);
    } catch (error) {
      return String(error);
    }
    return '';
  };

  test('in a command', () => {
    expect(said({ shortcut: 'Mod+B' })).toContain('already uses the shortcut');
    expect(said({ shortcut: 'Mod+T' })).toContain('browsers keep');
    expect(said({ shortcut: 'Ctrl+E' })).toContain('Write it like');
    expect(said({ id: 'Insert Date' })).toContain('"id" needs lowercase');
    expect(said({ places: ['slash'] })).toContain('"places" has "slash"');
    expect(said({ places: [] })).toContain('nobody can reach it');
    expect(said({ places: [], shortcut: 'Mod+Shift+L' })).toBe('');
  });

  test('in a trigger', () => {
    const items = () => [];
    expect(() => defineTrigger({ trigger: '/', label: 'More', items })).toThrow(
      'Use defineCommand'
    );
    expect(() =>
      defineTrigger({ trigger: '{ {', label: 'More', items })
    ).toThrow('without spaces');
  });
});

test('the ids a command cannot use are those of the menus', () => {
  const ids = [...slashItems, ...insertActions].map(({ id }) => id as string);
  expect([...new Set(ids)].sort()).toEqual([...builtInItems].sort());
});
