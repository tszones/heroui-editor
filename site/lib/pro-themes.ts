/**
 * Official HeroUI Pro themes are loaded on demand. Importing all of them
 * globally would leak unscoped component rules (for example Brutalism's global
 * heading transform) into the default theme, and keeping a previous theme's
 * chunk mounted would leak its global rules after switching back.
 */
const loaders: Record<string, () => Promise<{ default: string }>> = {
  glass: () => import('@heroui-pro/react/themes/glass?inline'),
  brutalism: () => import('@heroui-pro/react/themes/brutalism?inline'),
  mouve: () => import('@heroui-pro/react/themes/mouve?inline'),
};

/** Presets whose stylesheet arrives after the page. */
export const deferredThemes = Object.keys(loaders);

export function isBundledProTheme(name: string): boolean {
  return Object.hasOwn(loaders, name.trim());
}

const cache = new Map<string, string>();
let styleElement: HTMLStyleElement | null = null;
let requestId = 0;

async function fetchDesignSystemCss(
  name: string,
  loader: () => Promise<{ default: string }>
): Promise<string> {
  const { default: css } = await loader();
  cache.set(name, css);
  return css;
}

/** Fills the cache so the next `loadDesignSystemCss` applies in the same tick. */
export async function preloadDesignSystemCss(name: string): Promise<void> {
  const loader = loaders[name];
  if (!loader || cache.has(name)) return;
  await fetchDesignSystemCss(name, loader).catch(() => undefined);
}

function clearThemeStyle(): void {
  styleElement?.remove();
  styleElement = null;
}

export async function loadDesignSystemCss(
  designSystem: string | null | undefined
): Promise<void> {
  const name = designSystem?.trim();
  const loader = name ? loaders[name] : undefined;
  if (!name || !loader || (typeof document !== 'undefined' && document.documentElement.dataset.library === 'shadcn')) {
    requestId += 1;
    clearThemeStyle();
    return;
  }
  const currentRequest = ++requestId;
  let css = cache.get(name);
  if (css === undefined) css = await fetchDesignSystemCss(name, loader);
  if (currentRequest !== requestId || typeof document === 'undefined') return;
  if (!css) {
    clearThemeStyle();
    return;
  }
  if (!styleElement) {
    styleElement = document.createElement('style');
    styleElement.dataset.herouiProTheme = '';
    document.head.append(styleElement);
  }
  if (styleElement.dataset.theme !== name) {
    styleElement.textContent = css;
    styleElement.dataset.theme = name;
  }
}
