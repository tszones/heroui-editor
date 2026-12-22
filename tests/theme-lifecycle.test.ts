import { expect, test } from 'bun:test';
import { fileURLToPath } from 'node:url';
import { THEME_STORAGE_KEY } from '../site/lib/theme.ts';
import { CUSTOM_THEME_STORAGE_KEY } from '../site/lib/theme-editor-state.ts';
import * as customFacade from '../site/lib/theme-editor-store.ts';
import * as themeModule from '../site/lib/theme-module.ts';
import * as themeFacade from '../site/lib/theme-store.ts';

type FakeStyle = {
  id: string;
  dataset: Record<string, string>;
  textContent: string;
  remove: () => void;
};

function createFakeStyle(styles: FakeStyle[]): FakeStyle {
  const element: FakeStyle = {
    id: '',
    dataset: {},
    textContent: '',
    remove() {
      const index = styles.indexOf(element);
      if (index !== -1) styles.splice(index, 1);
    },
  };
  return element;
}

function createFakeDom() {
  const props = new Map<string, string>();
  const dataset: Record<string, string | undefined> = {
    themePreset: 'default',
    themeMode: 'light',
    themeResolved: 'light',
  };
  const classes = new Set<string>(['light']);
  const styles: FakeStyle[] = [];
  const root = {
    dataset,
    classList: {
      add: (...tokens: string[]) => {
        for (const token of tokens) classes.add(token);
      },
      remove: (...tokens: string[]) => {
        for (const token of tokens) classes.delete(token);
      },
      contains: (token: string) => classes.has(token),
    },
    style: {
      colorScheme: 'light',
      setProperty: (name: string, value: string) => props.set(name, value),
      removeProperty: (name: string) => props.delete(name),
    },
  };
  return {
    props,
    dataset,
    styles,
    classes,
    document: {
      documentElement: root,
      getElementById: (id: string) =>
        styles.find((style) => style.id === id) ?? null,
      createElement: () => createFakeStyle(styles),
      head: { append: (element: FakeStyle) => styles.push(element) },
    },
  };
}

type GlobalKey = 'document' | 'localStorage' | 'window';

function rememberGlobals(): Record<GlobalKey, PropertyDescriptor | undefined> {
  return {
    document: Object.getOwnPropertyDescriptor(globalThis, 'document'),
    localStorage: Object.getOwnPropertyDescriptor(globalThis, 'localStorage'),
    window: Object.getOwnPropertyDescriptor(globalThis, 'window'),
  };
}

function restoreGlobals(originals: ReturnType<typeof rememberGlobals>): void {
  for (const key of ['document', 'localStorage', 'window'] as const) {
    const original = originals[key];
    if (original) Object.defineProperty(globalThis, key, original);
    else delete (globalThis as Record<string, unknown>)[key];
  }
}

function createSchemeProbe() {
  const listeners = new Set<() => void>();
  let prefersDark = false;
  return {
    media: {
      get matches() {
        return prefersDark;
      },
      addEventListener: (_type: string, listener: () => void) => {
        listeners.add(listener);
      },
      removeEventListener: (_type: string, listener: () => void) => {
        listeners.delete(listener);
      },
    },
    emit(dark: boolean) {
      prefersDark = dark;
      for (const listener of listeners) listener();
    },
  };
}

function installBrowser(search = '') {
  const dom = createFakeDom();
  const storage = new Map<string, string>();
  const storageListeners = new Set<(event: { key: string | null }) => void>();
  const scheme = createSchemeProbe();
  const originals = rememberGlobals();
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: dom.document,
  });
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
      removeItem: (key: string) => storage.delete(key),
    },
  });
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: {
      location: { search },
      addEventListener: (
        type: string,
        listener: (event: { key: string | null }) => void
      ) => {
        if (type === 'storage') storageListeners.add(listener);
      },
      removeEventListener: (
        type: string,
        listener: (event: { key: string | null }) => void
      ) => {
        if (type === 'storage') storageListeners.delete(listener);
      },
      matchMedia: () => scheme.media,
    },
  });
  return {
    ...dom,
    storage,
    emitStorage(key: string | null) {
      for (const listener of storageListeners) listener({ key });
    },
    emitScheme: (dark: boolean) => scheme.emit(dark),
    restore: () => restoreGlobals(originals),
  };
}

test('theme facade is the theme module', () => {
  expect(themeFacade.importTheme).toBe(themeModule.importTheme);
  expect(themeFacade.selectPreset).toBe(themeModule.selectPreset);
  expect(themeFacade.switchMode).toBe(themeModule.switchMode);
  expect(themeFacade.updateTheme).toBe(themeModule.updateTheme);
  expect(customFacade.setCustomTheme).toBe(themeModule.setCustomTheme);
  expect(customFacade.resetCustomTheme).toBe(themeModule.resetCustomTheme);
});

test('importTheme applies the preset before the imported overrides', () => {
  const browser = installBrowser();
  try {
    themeFacade.switchMode('light');
    customFacade.setCustomThemeToken('light', '--accent', 'stale-accent');
    themeFacade.importTheme({
      preset: 'sky',
      state: {
        light: { '--accent': 'imported-accent' },
        dark: { '--accent': 'imported-dark' },
        customCss: '.imported { color: var(--accent); }',
      },
    });
    expect(browser.dataset.themePreset).toBe('sky');
    expect(browser.dataset.theme).toBe('sky-light');
    expect(browser.props.get('--accent')).toBe('imported-accent');
    expect(browser.styles[0]?.textContent).toContain('.imported');
    expect(browser.dataset.customTheme).toBe('true');
    expect(customFacade.getCustomThemeSnapshot().light['--accent']).toBe(
      'imported-accent'
    );
    expect(browser.storage.get(THEME_STORAGE_KEY)).toContain('"preset":"sky"');
    expect(browser.storage.get(CUSTOM_THEME_STORAGE_KEY)).toContain(
      'imported-accent'
    );
    expect(browser.storage.get(CUSTOM_THEME_STORAGE_KEY)).not.toContain(
      'stale-accent'
    );
  } finally {
    browser.restore();
  }
});

test('selecting a preset clears overrides; the same preset keeps them', () => {
  const browser = installBrowser();
  try {
    themeFacade.switchMode('light');
    themeFacade.selectPreset('default');
    customFacade.setCustomThemeToken('light', '--radius', '1rem');
    customFacade.setCustomThemeCss('.keep { color: var(--accent); }');
    themeFacade.selectPreset('default');
    expect(browser.props.get('--radius')).toBe('1rem');
    themeFacade.selectPreset('mint');
    expect(browser.dataset.themePreset).toBe('mint');
    expect(browser.dataset.theme).toBe('mint-light');
    expect(customFacade.getCustomThemeSnapshot()).toEqual({
      light: {},
      dark: {},
      customCss: '',
    });
    expect(browser.props.size).toBe(0);
    expect(browser.styles).toHaveLength(0);
    expect(browser.dataset.customTheme).toBeUndefined();
    expect(browser.storage.has(CUSTOM_THEME_STORAGE_KEY)).toBe(false);
    expect(browser.storage.get(THEME_STORAGE_KEY)).toContain('"preset":"mint"');
  } finally {
    browser.restore();
  }
});

test('system mode follows the OS scheme and keeps both override sets', () => {
  const browser = installBrowser();
  const detach = themeFacade.subscribeTheme(() => undefined);
  try {
    customFacade.setCustomTheme({
      light: { '--accent': 'light-accent' },
      dark: { '--accent': 'dark-accent' },
      customCss: '',
    });
    themeFacade.switchMode('system');
    expect(browser.dataset.themeMode).toBe('system');
    expect(browser.dataset.themeResolved).toBe('light');
    expect(browser.props.get('--accent')).toBe('light-accent');
    browser.emitScheme(true);
    expect(browser.dataset.themeMode).toBe('system');
    expect(browser.dataset.themeResolved).toBe('dark');
    expect(browser.classes.has('dark')).toBe(true);
    expect(browser.props.get('--accent')).toBe('dark-accent');
    expect(browser.storage.get(THEME_STORAGE_KEY)).toContain('"mode":"system"');
    browser.emitScheme(false);
    expect(browser.props.get('--accent')).toBe('light-accent');
    expect(browser.storage.get(THEME_STORAGE_KEY)).toContain('"mode":"system"');
    expect(customFacade.getCustomThemeSnapshot().dark['--accent']).toBe(
      'dark-accent'
    );
  } finally {
    detach();
    browser.restore();
  }
});

test('cross-tab storage syncs preset and overrides without dropping the other', () => {
  const browser = installBrowser();
  const detachTheme = themeFacade.subscribeTheme(() => undefined);
  const detachCustom = customFacade.subscribeCustomTheme(() => undefined);
  try {
    themeFacade.selectPreset('sky');
    customFacade.setCustomThemeToken('light', '--accent', 'local-accent');
    browser.storage.set(
      THEME_STORAGE_KEY,
      JSON.stringify({ preset: 'lavender', mode: 'dark' })
    );
    browser.emitStorage(THEME_STORAGE_KEY);
    expect(browser.dataset.themePreset).toBe('lavender');
    expect(browser.dataset.themeResolved).toBe('dark');
    expect(browser.props.get('--accent')).toBeUndefined();
    browser.storage.set(
      CUSTOM_THEME_STORAGE_KEY,
      JSON.stringify({
        light: { '--accent': 'remote-light' },
        dark: { '--accent': 'remote-dark' },
        customCss: '',
      })
    );
    browser.emitStorage(CUSTOM_THEME_STORAGE_KEY);
    expect(browser.dataset.themePreset).toBe('lavender');
    expect(browser.props.get('--accent')).toBe('remote-dark');
    browser.storage.delete(CUSTOM_THEME_STORAGE_KEY);
    browser.emitStorage(CUSTOM_THEME_STORAGE_KEY);
    expect(browser.props.size).toBe(0);
    expect(browser.dataset.customTheme).toBeUndefined();
    expect(browser.dataset.themePreset).toBe('lavender');
    browser.emitStorage(null);
    expect(browser.dataset.themePreset).toBe('lavender');
  } finally {
    detachTheme();
    detachCustom();
    browser.restore();
  }
});

test('reset clears overrides and leaves the selected preset in place', () => {
  const browser = installBrowser();
  try {
    themeFacade.selectPreset('rabbit');
    customFacade.setCustomThemeCss('.gone { color: var(--accent); }');
    customFacade.setCustomThemeToken('light', '--accent', 'gone-accent');
    customFacade.resetCustomTheme();
    expect(browser.props.size).toBe(0);
    expect(browser.styles).toHaveLength(0);
    expect(browser.dataset.customTheme).toBeUndefined();
    expect(browser.dataset.themePreset).toBe('rabbit');
    expect(customFacade.getCustomThemeSnapshot().customCss).toBe('');
    expect(browser.storage.has(CUSTOM_THEME_STORAGE_KEY)).toBe(false);
    expect(browser.storage.get(THEME_STORAGE_KEY)).toContain(
      '"preset":"rabbit"'
    );
  } finally {
    browser.restore();
  }
});

test.each([
  ['/themes', 'shared'],
  ['/zh-CN/themes', 'shared'],
  ['/', 'stored'],
  ['/cli', 'official'],
  ['/zh-CN/login', 'official'],
])('a theme link opened at %s shows the %s theme', async (path, expected) => {
  const script = fileURLToPath(
    new URL('./support/theme-query-startup.ts', import.meta.url)
  );
  const child = Bun.spawn([process.execPath, script, path, expected], {
    stdout: 'pipe',
    stderr: 'pipe',
  });
  const [stdout, stderr, exitCode] = await Promise.all([
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
    child.exited,
  ]);
  expect(exitCode, stderr).toBe(0);
  expect(stdout.trim()).toBe('ok');
});
