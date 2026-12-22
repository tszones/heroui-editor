import { afterEach, expect, test } from 'bun:test';
import {
  asRun,
  ThemeHistory,
} from '../site/components/theme-stage/use-theme-history.ts';
import {
  resetCustomTheme,
  setCustomThemeToken,
} from '../site/lib/theme-editor-store.ts';
import { getCustomThemeSnapshot } from '../site/lib/theme-module.ts';
import { getThemeSnapshot, updateTheme } from '../site/lib/theme-store.ts';

const settle = () => Promise.resolve();
const radius = () => getCustomThemeSnapshot().light['--radius'];

afterEach(() => {
  updateTheme({ preset: 'default' });
  resetCustomTheme();
});

test('undo and redo walk through edits', async () => {
  const history = new ThemeHistory();
  const stop = history.subscribe(() => undefined);
  setCustomThemeToken('light', '--radius', '1rem');
  await settle();
  setCustomThemeToken('light', '--radius', '2rem');
  await settle();
  history.move(-1);
  expect(radius()).toBe('1rem');
  history.move(-1);
  expect(radius()).toBeUndefined();
  history.move(1);
  expect(radius()).toBe('1rem');
  stop();
});

test('choosing a theme is one step, and undo brings the edits back', async () => {
  const history = new ThemeHistory();
  const stop = history.subscribe(() => undefined);
  setCustomThemeToken('light', '--radius', '2rem');
  await settle();
  updateTheme({ preset: 'mint' });
  await settle();
  expect(radius()).toBeUndefined();
  expect(history.getSnapshot().steps).toHaveLength(3);
  history.move(-1);
  expect(getThemeSnapshot().preset).toBe('default');
  expect(radius()).toBe('2rem');
  stop();
});

test('an edit after undo drops the redo steps', async () => {
  const history = new ThemeHistory();
  const stop = history.subscribe(() => undefined);
  setCustomThemeToken('light', '--radius', '1rem');
  await settle();
  history.move(-1);
  setCustomThemeToken('light', '--radius', '3rem');
  await settle();
  const { steps, at } = history.getSnapshot();
  expect(at).toBe(steps.length - 1);
  history.move(1);
  expect(radius()).toBe('3rem');
  stop();
});

test('one run of key presses is one step, and undo ends the run', async () => {
  const history = new ThemeHistory();
  const stop = history.subscribe(() => undefined);
  const keys = Symbol();
  const press = async (run: symbol, value: string) => {
    asRun(run, () => setCustomThemeToken('light', '--radius', value));
    await settle();
  };
  await press(keys, '1rem');
  await press(keys, '2rem');
  await press(keys, '3rem');
  expect(history.getSnapshot().steps).toHaveLength(2);
  await press(Symbol(), '4rem');
  expect(history.getSnapshot().steps).toHaveLength(3);
  history.move(-1);
  expect(radius()).toBe('3rem');
  await press(keys, '5rem');
  history.move(-1);
  expect(radius()).toBe('3rem');
  history.move(-1);
  expect(radius()).toBeUndefined();
  stop();
});
