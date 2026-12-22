/**
 * Theme presets and appearance modes for the site. The same rules are mirrored
 * by the inline bootstrap script in `site/index.html` and `site/public/404.html`,
 * which apply the stored theme before first paint to avoid a flash.
 */
import { DEFAULT_DESIGN_SYSTEM } from './design-system-config.ts';
import { DESIGN_PRESETS, LEGACY_PRESETS } from './theme-presets.ts';
export const THEME_PRESETS = [...DESIGN_PRESETS, ...LEGACY_PRESETS] as const;
export const THEME_MODES = ['light', 'dark', 'system'] as const;
export const THEME_STORAGE_KEY = 'heroui-editor-theme';

export type KnownThemePreset = (typeof THEME_PRESETS)[number];
export type ThemePreset = KnownThemePreset | (string & {});
export type ThemeMode = (typeof THEME_MODES)[number];
export type ResolvedThemeMode = Exclude<ThemeMode, 'system'>;

export interface ThemeSelection {
  preset: ThemePreset;
  mode: ThemeMode;
  vibrant?: boolean;
}

export interface ThemeState extends ThemeSelection {
  resolved: ResolvedThemeMode;
}

export interface ThemeRoot {
  classList: {
    add: (...tokens: string[]) => void;
    remove: (...tokens: string[]) => void;
  };
  dataset: Record<string, string | undefined>;
  style: { colorScheme: string };
}

const DEFAULT_SELECTION: ThemeSelection = { preset: 'default', mode: 'system' };
export const DEFAULT_THEME_STATE: ThemeState = {
  ...DEFAULT_SELECTION,
  resolved: 'light',
};
const PRESET_LABELS: Record<string, string> = {
  default: 'Default',
  sky: 'Sky',
  lavender: 'Lavender',
  mint: 'Mint',
  netflix: 'Netflix',
  uber: 'Uber',
  spotify: 'Spotify',
  coinbase: 'Coinbase',
  airbnb: 'Airbnb',
  discord: 'Discord',
  rabbit: 'Rabbit',
  glass: 'Glass',
  brutalism: 'Brutalism',
  mouve: 'Mouve',
};
const MODE_LABELS: Record<ThemeMode, string> = {
  light: 'Light',
  dark: 'Dark',
  system: 'System',
};
const VALID_NAME = /^[a-z0-9](?:[a-z0-9._-]{0,62}[a-z0-9])?$/i;
export const THEME_NAMED_CLASSES = [
  'light',
  'dark',
  'glass',
  'brutalism',
  'mouve',
  'glass-light',
  'glass-dark',
  'brutalism-light',
  'brutalism-dark',
  'mouve-light',
  'mouve-dark',
  ...DESIGN_PRESETS.flatMap((preset) => [
    preset,
    `${preset}-light`,
    `${preset}-dark`,
  ]),
];

/** Accepts any official exported theme name (`glass`, `acme-design-system`). */
export function normalizePresetName(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const name = value.trim();
  if (!name || !VALID_NAME.test(name)) return null;
  return name;
}

export function presetLabel(preset: ThemePreset): string {
  return PRESET_LABELS[preset] ?? preset;
}

export function modeLabel(mode: ThemeMode): string {
  return MODE_LABELS[mode];
}

function isMode(value: unknown): value is ThemeMode {
  return THEME_MODES.includes(value as ThemeMode);
}

function parseLegacyString(raw: string): ThemeSelection {
  if (isMode(raw)) return { preset: 'default', mode: raw };
  const variant = raw.match(/^(.+)-(light|dark)$/);
  if (variant) {
    const preset = normalizePresetName(variant[1]);
    if (preset) return { preset, mode: variant[2] as ResolvedThemeMode };
  }
  if ((THEME_PRESETS as readonly string[]).includes(raw))
    return { preset: raw, mode: 'system' };
  return { ...DEFAULT_SELECTION };
}

/** Accepts the current JSON state and legacy string values. */
export function parseStoredTheme(raw: string | null): ThemeSelection {
  if (!raw) return { ...DEFAULT_SELECTION };
  if (!raw.trimStart().startsWith('{')) return parseLegacyString(raw);
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return { ...DEFAULT_SELECTION };
    const value = parsed as Record<string, unknown>;
    return {
      preset: normalizePresetName(value.preset) ?? 'default',
      mode: isMode(value.mode) ? value.mode : 'system',
      ...(value.vibrant === true ? { vibrant: true } : {}),
    };
  } catch {
    return { ...DEFAULT_SELECTION };
  }
}

/** Query override: `?design-system=<name>`, `?theme=<name|light|dark>`, `?scheme=`. */
export function parseThemeQuery(search: string): Partial<ThemeSelection> {
  const params = new URLSearchParams(search);
  const query: Partial<ThemeSelection> = {};
  const direct = params.get('design-system');
  const theme = params.get('theme');
  const preset =
    direct !== null
      ? normalizePresetName(direct)
      : theme && !isMode(theme)
        ? normalizePresetName(theme)
        : null;
  if (preset) query.preset = preset;
  const scheme =
    params.get('scheme') ?? (theme && isMode(theme) ? theme : null);
  if (scheme && isMode(scheme)) query.mode = scheme;
  return query;
}

export function configuredDesignSystem(): string {
  const onWindow = (globalThis as { __HEROUI_EDITOR_DESIGN_SYSTEM__?: unknown })
    .__HEROUI_EDITOR_DESIGN_SYSTEM__;
  return (
    normalizePresetName(onWindow) ??
    normalizePresetName(DEFAULT_DESIGN_SYSTEM) ??
    'default'
  );
}

export function resolveThemeMode(
  mode: ThemeMode,
  prefersDark: boolean
): ResolvedThemeMode {
  if (mode === 'system') return prefersDark ? 'dark' : 'light';
  return mode;
}

export function selectionFromState(state: ThemeState): ThemeSelection {
  return {
    preset: state.preset,
    mode: state.mode,
    ...(state.vibrant ? { vibrant: true } : {}),
  };
}

export function themeState(
  selection: ThemeSelection,
  prefersDark: boolean
): ThemeState {
  return {
    ...selection,
    resolved: resolveThemeMode(selection.mode, prefersDark),
  };
}

/** HeroUI reads both the color-mode class and `data-theme`. */
export function themeVariantClass(
  preset: ThemePreset,
  resolved: ResolvedThemeMode
): string | null {
  return preset === 'default' ? null : `${preset}-${resolved}`;
}

export function themeDataTheme(
  preset: ThemePreset,
  resolved: ResolvedThemeMode
): string {
  return themeVariantClass(preset, resolved) ?? resolved;
}

export function applyTheme(root: ThemeRoot, state: ThemeState): void {
  const variant = themeVariantClass(state.preset, state.resolved);
  const previous = root.dataset.themePreset;
  const cleanup = [...THEME_NAMED_CLASSES];
  if (previous && !THEME_NAMED_CLASSES.includes(previous))
    cleanup.push(previous, `${previous}-light`, `${previous}-dark`);
  root.classList.remove(...cleanup);
  root.classList.add(state.resolved);
  if (variant && state.preset !== 'default')
    root.classList.add(state.preset, variant);
  root.dataset.theme = themeDataTheme(state.preset, state.resolved);
  root.dataset.themePreset = state.preset;
  root.dataset.themeMode = state.mode;
  root.dataset.vibrantPalette = String(state.vibrant === true);
  root.dataset.themeResolved = state.resolved;
  root.style.colorScheme = state.resolved;
}

export function readThemeFromDocument(
  root: ThemeRoot = document.documentElement
): ThemeState | null {
  const preset = normalizePresetName(root.dataset.themePreset);
  const mode = root.dataset.themeMode;
  const resolved = root.dataset.themeResolved;
  if (!preset || !isMode(mode)) return null;
  if (resolved !== 'light' && resolved !== 'dark') return null;
  return {
    preset,
    mode,
    resolved,
    ...(root.dataset.vibrantPalette === 'true' ? { vibrant: true } : {}),
  };
}

export function dynamicPresetClasses(preset: ThemePreset): string[] {
  if (preset === 'default' || THEME_NAMED_CLASSES.includes(preset)) return [];
  return [preset, `${preset}-light`, `${preset}-dark`];
}
