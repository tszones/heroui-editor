import { expect, test } from 'bun:test';
import { parseKeys, readShortcuts } from './browsers/documented-keys.mjs';
import { checks } from './browsers/scenes/shortcuts.mjs';

const english = readShortcuts();
const chinese = readShortcuts('zh-CN/');
/** Typed text, which the Markdown tests cover. */
const isKeys = ({ section }) => section !== 'markdown-triggers';

test('every shortcut on the page is pressed in a real browser', () => {
  const page = english
    .filter(isKeys)
    .map(({ section, columns, cells }) => {
      const action = columns.includes('Key') ? cells[1] : cells[0];
      return `${section}: ${action}`;
    })
    .sort();
  const pressed = Object.entries(checks)
    .flatMap(([section, rows]) =>
      Object.keys(rows).map((action) => `${section}: ${action}`)
    )
    .sort();
  expect(pressed).toEqual(page);
});

test('the Chinese page has the same rows and keys', () => {
  const shape = (rows) =>
    rows.map(({ section, columns }) => `${section} ${columns.length}`);
  expect(shape(chinese)).toEqual(shape(english));
  const macKeys = (rows) =>
    rows
      .filter(({ columns }) => columns.includes('macOS'))
      .map(({ cells }) => cells[1].replace(/[^\x20-\x7e]/g, ''))
      .map((keys) => keys.split(' ')[0]);
  expect(macKeys(chinese)).toEqual(macKeys(english));
});

test('reads keys the way the page writes them', () => {
  expect(parseKeys('Command Option 1 to 3')).toEqual([
    'Meta+Alt+1',
    'Meta+Alt+2',
    'Meta+Alt+3',
  ]);
  expect(parseKeys('Control Alt 1 to 2 or Control Shift 1 to 2')).toEqual([
    'Control+Alt+1',
    'Control+Alt+2',
    'Control+Shift+1',
    'Control+Shift+2',
  ]);
  expect(parseKeys('Control Shift Arrow Up / Down')).toEqual([
    'Control+Shift+ArrowUp',
    'Control+Shift+ArrowDown',
  ]);
  expect(parseKeys('Tab / Shift + Tab')).toEqual(['Tab', 'Shift+Tab']);
  expect(parseKeys('Command /')).toEqual(['Meta+/']);
  expect(parseKeys('Command / or Control /')).toEqual(['Meta+/', 'Control+/']);
});
