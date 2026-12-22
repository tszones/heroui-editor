/** Editable HeroUI Design System token metadata. */

export type ThemeTokenMode = 'light' | 'dark';
export type ThemeTokenMap = Record<string, string>;
export type ThemeTokenKind = 'color' | 'length' | 'text';

export interface ThemeTokenGroup {
  id: string;
  tokens: readonly string[];
}

export const THEME_TOKEN_GROUPS: readonly ThemeTokenGroup[] = [
  {
    id: 'surfaces',
    tokens: [
      '--background',
      '--foreground',
      '--surface',
      '--surface-foreground',
      '--surface-secondary',
      '--surface-tertiary',
      '--overlay',
      '--overlay-foreground',
      '--default',
      '--default-foreground',
      '--muted',
    ],
  },
  {
    id: 'accents',
    tokens: [
      '--accent',
      '--accent-foreground',
      '--accent-hover',
      '--accent-soft',
      '--focus',
      '--link',
      '--danger',
      '--danger-foreground',
      '--success',
      '--success-foreground',
      '--warning',
      '--warning-foreground',
    ],
  },
  {
    id: 'fields',
    tokens: [
      '--field-background',
      '--field-foreground',
      '--field-placeholder',
      '--field-border',
      '--segment',
      '--scrollbar',
      '--border',
      '--separator',
    ],
  },
  {
    id: 'shape',
    tokens: [
      '--radius',
      '--field-radius',
      '--spacing',
      '--border-width',
      '--field-border-width',
    ],
  },
  {
    id: 'type',
    tokens: ['--font-sans', '--font-heading', '--font-mono'],
  },
  {
    id: 'effects',
    tokens: [
      '--surface-shadow',
      '--overlay-shadow',
      '--field-shadow',
      '--glass-blur',
      '--background-gradient',
    ],
  },
];

export const THEME_TOKEN_ORDER: readonly string[] = THEME_TOKEN_GROUPS.flatMap(
  (group) => group.tokens
);

const TOKEN_KINDS: Record<string, ThemeTokenKind> = {
  '--radius': 'length',
  '--field-radius': 'length',
  '--spacing': 'length',
  '--border-width': 'length',
  '--field-border-width': 'length',
  '--glass-blur': 'length',
  '--font-sans': 'text',
  '--font-heading': 'text',
  '--font-mono': 'text',
  '--surface-shadow': 'text',
  '--overlay-shadow': 'text',
  '--field-shadow': 'text',
  '--background-gradient': 'text',
};

export function tokenKind(name: string): ThemeTokenKind {
  if (TOKEN_KINDS[name]) return TOKEN_KINDS[name];
  return name.includes('font') ||
    name.includes('shadow') ||
    name.includes('gradient')
    ? 'text'
    : 'color';
}

/** HeroUI Pro exports also use `--border-width-field` for field border width. */
export const TOKEN_ALIASES: Record<string, string> = {
  '--field-border-width': '--border-width-field',
};
export const CANONICAL_BY_ALIAS: Record<string, string> = {
  '--border-width-field': '--field-border-width',
};

export const VALID_TOKEN_NAME = /^--[a-zA-Z0-9_-]+$/;
export const INVALID_TOKEN_VALUE = /[;{}<>]|<\/style/i;

export function normalizeTokenValue(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const normalized = value.replace(/\s+/g, ' ').trim();
  if (!normalized || normalized.length > 2000) return null;
  if (INVALID_TOKEN_VALUE.test(normalized)) return null;
  return normalized;
}

export function normalizeTokenName(name: unknown): string | null {
  if (typeof name !== 'string') return null;
  const trimmed = name.trim();
  return VALID_TOKEN_NAME.test(trimmed) ? trimmed : null;
}
