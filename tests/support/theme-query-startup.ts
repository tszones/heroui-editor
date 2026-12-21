/**
 * Fresh-process check: `?custom=` beats stored overrides on first load.
 * The theme module is a process singleton, so this file is spawned, not
 * imported by the suite.
 */

import { THEME_STORAGE_KEY } from '../../site/lib/theme.ts';
import { CUSTOM_THEME_STORAGE_KEY } from '../../site/lib/theme-editor-state.ts';
import { encodeCustomTheme } from '../../site/lib/theme-share.ts';

const storedValue = 'stored-accent';
const sharedValue = 'shared-accent';
const storage = new Map<string, string>([
  [
    CUSTOM_THEME_STORAGE_KEY,
    JSON.stringify({
      light: { '--accent': storedValue },
      dark: {},
      customCss: '.stored { color: var(--accent); }',
    }),
  ],
]);
const props = new Map<string, string>();
const dataset: Record<string, string | undefined> = {};
const styles: Array<{ id: string; textContent: string; remove: () => void }> =
  [];

function createStyleElement(): (typeof styles)[number] {
  const element = {
    id: '',
    textContent: '',
    remove() {
      const index = styles.indexOf(element);
      if (index !== -1) styles.splice(index, 1);
    },
  };
  return element;
}

function installDocument(): void {
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: {
      documentElement: {
        dataset,
        classList: { contains: () => false },
        style: {
          colorScheme: 'light',
          setProperty: (name: string, value: string) => props.set(name, value),
          removeProperty: (name: string) => props.delete(name),
        },
      },
      getElementById: (id: string) => styles.find((style) => style.id === id),
      createElement: () => createStyleElement(),
      head: {
        append: (element: (typeof styles)[number]) => styles.push(element),
      },
    },
  });
}

function installStorage(): void {
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
      removeItem: (key: string) => storage.delete(key),
    },
  });
}

function installWindow(): void {
  const encoded = encodeCustomTheme({
    light: { '--accent': sharedValue },
    dark: {},
    customCss: '',
  });
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: {
      location: { search: `?custom=${encoded}` },
      addEventListener() {},
      removeEventListener() {},
      matchMedia: () => ({
        matches: false,
        addEventListener() {},
        removeEventListener() {},
      }),
    },
  });
}

function installBrowser(): void {
  installDocument();
  installStorage();
  installWindow();
}

installBrowser();
const theme = await import('../../site/lib/theme-module.ts');
await theme.prepareTheme();
const snapshot = theme.getCustomThemeSnapshot();
const persisted = storage.get(CUSTOM_THEME_STORAGE_KEY) ?? '';
if (snapshot.light['--accent'] !== sharedValue) {
  throw new Error(`query lost: ${JSON.stringify(snapshot)}`);
}
if (!persisted.includes(sharedValue) || persisted.includes(storedValue)) {
  throw new Error(`query was not stored: ${persisted}`);
}
if (props.get('--accent') !== sharedValue) {
  throw new Error(`query was not applied: ${props.get('--accent')}`);
}
if (dataset.customTheme !== 'true') {
  throw new Error('custom theme flag missing');
}
if (storage.has(THEME_STORAGE_KEY)) {
  throw new Error('custom share wrote the preset key');
}
process.stdout.write('ok\n');
