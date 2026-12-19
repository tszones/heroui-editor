import { expect, test } from 'bun:test';
import { CUSTOM_THEME_STORAGE_KEY } from '../site/lib/theme-editor-state.ts';

type ThemeEditorStore = typeof import('../site/lib/theme-editor-store.ts');
type ThemeStore = typeof import('../site/lib/theme-store.ts');

function createFakeDom() {
  const props = new Map<string, string>();
  const dataset: Record<string, string | undefined> = {
    themePreset: 'default',
    themeMode: 'light',
    themeResolved: 'light',
  };
  const classes = new Set<string>(['light']);
  const styles: Array<{
    id: string;
    dataset: Record<string, string>;
    textContent: string;
    remove: () => void;
  }> = [];
  const rootStyle = {
    colorScheme: 'light',
    setProperty(name: string, value: string) {
      props.set(name, value);
    },
    removeProperty(name: string) {
      props.delete(name);
    },
  };
  const rootElement = {
    dataset,
    classList: {
      add: (...tokens: string[]) => {
        tokens.forEach((token) => {
          classes.add(token);
        });
      },
      remove: (...tokens: string[]) => {
        tokens.forEach((token) => {
          classes.delete(token);
        });
      },
      contains: (token: string) => classes.has(token),
    },
    style: rootStyle,
  };
  const fakeDocument = {
    documentElement: rootElement,
    getElementById(id: string) {
      return styles.find((style) => style.id === id) ?? null;
    },
    createElement() {
      const element = {
        id: '',
        dataset: {} as Record<string, string>,
        textContent: '',
        remove() {
          const index = styles.indexOf(element);
          if (index !== -1) styles.splice(index, 1);
        },
      };
      return element;
    },
    head: {
      append(element: (typeof styles)[number]) {
        styles.push(element);
      },
    },
  };
  return { props, dataset, styles, fakeDocument };
}

function createFakeStorage() {
  const storage = new Map<string, string>([
    [
      CUSTOM_THEME_STORAGE_KEY,
      JSON.stringify({
        light: { '--accent': 'oklch(0.5 0.1 20)' },
        dark: { '--accent': 'oklch(0.8 0.1 20)' },
        customCss: '.persisted { letter-spacing: 0.02em; }',
      }),
    ],
  ]);
  return {
    storage,
    fakeStorage: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => {
        storage.set(key, value);
      },
      removeItem: (key: string) => {
        storage.delete(key);
      },
    },
  };
}

async function withFakeBrowser(
  run: (
    dom: ReturnType<typeof createFakeDom>,
    storage: Map<string, string>,
    store: ThemeEditorStore,
    themeStore: ThemeStore
  ) => Promise<void>
) {
  const dom = createFakeDom();
  const { storage, fakeStorage } = createFakeStorage();
  const originals = {
    document: Object.getOwnPropertyDescriptor(globalThis, 'document'),
    localStorage: Object.getOwnPropertyDescriptor(globalThis, 'localStorage'),
    window: Object.getOwnPropertyDescriptor(globalThis, 'window'),
  };
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: dom.fakeDocument,
  });
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: fakeStorage,
  });
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: {
      location: { search: '' },
      addEventListener() {},
      removeEventListener() {},
      matchMedia: () => ({
        matches: false,
        addEventListener() {},
        removeEventListener() {},
      }),
    },
  });
  try {
    const store = await import('../site/lib/theme-editor-store.ts');
    const themeStore = await import('../site/lib/theme-store.ts');
    await run(dom, storage, store, themeStore);
  } finally {
    for (const key of ['document', 'localStorage', 'window'] as const) {
      const original = originals[key];
      if (original) Object.defineProperty(globalThis, key, original);
      else delete (globalThis as Record<string, unknown>)[key];
    }
  }
}

test('store persists, applies per mode and resets custom overrides', async () => {
  await withFakeBrowser(
    async ({ props, dataset, styles }, storage, store, themeStore) => {
      store.resetCustomTheme();
      store.setCustomThemeCss('.custom { color: var(--accent); }');
      store.setCustomThemeToken('light', '--accent', 'oklch(0.55 0.2 30)');
      store.setCustomThemeToken('dark', '--accent', 'oklch(0.85 0.12 30)');
      expect(props.get('--accent')).toBe('oklch(0.55 0.2 30)');
      expect(styles[0]?.textContent).toBe('.custom { color: var(--accent); }');
      expect(dataset.customTheme).toBe('true');
      expect(storage.get(CUSTOM_THEME_STORAGE_KEY)).toContain('0.55 0.2 30');
      themeStore.updateTheme({ mode: 'dark' });
      expect(dataset.themeResolved).toBe('dark');
      expect(props.get('--accent')).toBe('oklch(0.85 0.12 30)');
      themeStore.updateTheme({ mode: 'light' });
      expect(props.get('--accent')).toBe('oklch(0.55 0.2 30)');
      store.resetCustomTheme();
      expect(props.size).toBe(0);
      expect(store.getCustomThemeSnapshot().light).toEqual({});
    }
  );
});

test('official preset selection clears stale custom overrides', async () => {
  await withFakeBrowser(
    async ({ props, dataset, styles }, storage, store, themeStore) => {
      store.setCustomThemeToken('light', '--accent', 'oklch(0.55 0.2 30)');
      store.setCustomThemeCss('.custom { color: red; }');
      themeStore.updateTheme({ preset: 'sky' });
      expect(store.getCustomThemeSnapshot().light).toEqual({});
      expect(store.getCustomThemeSnapshot().dark).toEqual({});
      expect(store.getCustomThemeSnapshot().customCss).toBe('');
      expect(props.size).toBe(0);
      expect(styles).toHaveLength(0);
      expect(dataset.customTheme).toBeUndefined();
      expect(dataset.themePreset).toBe('sky');
      expect(storage.has(CUSTOM_THEME_STORAGE_KEY)).toBe(false);
      store.setCustomThemeToken('light', '--radius', '1rem');
      expect(props.get('--radius')).toBe('1rem');
      store.resetCustomTheme();
      expect(props.size).toBe(0);
    }
  );
});

test('random theme writes both modes, keeps custom CSS, and reset clears it', async () => {
  await withFakeBrowser(async ({ props }, _storage, store, themeStore) => {
    store.resetCustomTheme();
    store.setCustomThemeCss('.keep { color: var(--accent); }');
    const first = store.applyRandomCustomTheme(() => 0.2);
    const second = store.applyRandomCustomTheme(() => 0.8);
    expect(first.light['--accent']).not.toBe(second.light['--accent']);
    expect(second.customCss).toContain('.keep');
    expect(second.dark['--background']).toBeTruthy();
    expect(props.get('--accent')).toBe(second.light['--accent']);
    themeStore.updateTheme({ mode: 'dark' });
    expect(props.get('--accent')).toBe(second.dark['--accent']);
    themeStore.updateTheme({ mode: 'light' });
    store.resetCustomTheme();
    expect(store.getCustomThemeSnapshot().light).toEqual({});
    expect(store.getCustomThemeSnapshot().customCss).toBe('');
    expect(props.size).toBe(0);
  });
});
