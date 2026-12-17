/** Display fallbacks for the Design System token inputs. */
import type { ThemeTokenMap, ThemeTokenMode } from './theme-token-defs.ts';

const LIGHT_DEFAULTS: ThemeTokenMap = {
  '--background': 'oklch(0.9702 0 0)',
  '--foreground': 'oklch(0.2103 0.0059 285.89)',
  '--surface': 'oklch(1 0 0)',
  '--surface-foreground': 'var(--foreground)',
  '--surface-secondary': 'oklch(0.9524 0.0013 286.37)',
  '--surface-tertiary': 'oklch(0.9373 0.0013 286.37)',
  '--overlay': 'oklch(1 0 0)',
  '--overlay-foreground': 'var(--foreground)',
  '--default': 'oklch(94% 0.001 286.375)',
  '--default-foreground': 'oklch(0.2103 0.0059 285.89)',
  '--muted': 'oklch(0.5517 0.0138 285.94)',
  '--accent': 'oklch(0.6204 0.195 253.83)',
  '--accent-foreground': 'oklch(1 0 0)',
  '--accent-hover':
    'color-mix(in oklab, var(--accent) 90%, var(--accent-foreground) 10%)',
  '--accent-soft': 'color-mix(in oklab, var(--accent) 15%, transparent)',
  '--focus': 'var(--accent)',
  '--link': 'var(--foreground)',
  '--danger': 'oklch(0.6532 0.2328 25.74)',
  '--danger-foreground': 'oklch(1 0 0)',
  '--success': 'oklch(0.7329 0.1935 150.81)',
  '--success-foreground': 'oklch(0.2103 0.0059 285.89)',
  '--warning': 'oklch(0.7819 0.1585 72.33)',
  '--warning-foreground': 'oklch(0.2103 0.0059 285.89)',
  '--field-background': 'oklch(1 0 0)',
  '--field-foreground': 'oklch(0.2103 0.0059 285.89)',
  '--field-placeholder': 'oklch(0.5517 0.0138 285.94)',
  '--field-border': 'transparent',
  '--segment': 'oklch(1 0 0)',
  '--scrollbar': 'oklch(0.2103 0.0059 285.89 / 0.15)',
  '--border': 'oklch(90% 0.004 286.32)',
  '--separator': 'oklch(92% 0.004 286.32)',
  '--radius': '0.5rem',
  '--field-radius': 'calc(var(--radius) * 1.5)',
  '--spacing': '0.25rem',
  '--border-width': '1px',
  '--field-border-width': '0px',
  '--font-sans':
    '"Inter Variable", ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif',
  '--font-heading': 'var(--font-sans)',
  '--font-mono':
    '"Geist Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
  '--surface-shadow':
    '0 0 0 1px oklch(0 0 0 / 0.04), 0 1px 2px 0 oklch(0 0 0 / 0.04)',
  '--overlay-shadow':
    '0 2px 8px 0 oklch(0 0 0 / 0.06), 0 -6px 12px 0 oklch(0 0 0 / 0.03), 0 14px 28px 0 oklch(0 0 0 / 0.08)',
  '--field-shadow':
    '0 0 0 1px oklch(0 0 0 / 0.04), 0 1px 2px 0 oklch(0 0 0 / 0.04)',
  '--glass-blur': '0px',
  '--background-gradient': 'none',
};

const DARK_DEFAULTS: ThemeTokenMap = {
  '--background': 'oklch(12% 0.005 285.823)',
  '--foreground': 'oklch(0.9911 0 0)',
  '--surface': 'oklch(0.2103 0.0059 285.89)',
  '--surface-foreground': 'var(--foreground)',
  '--surface-secondary': 'oklch(0.257 0.0037 286.14)',
  '--surface-tertiary': 'oklch(0.2721 0.0024 247.91)',
  '--overlay': 'oklch(0.2103 0.0059 285.89)',
  '--overlay-foreground': 'var(--foreground)',
  '--default': 'oklch(27.4% 0.006 286.033)',
  '--default-foreground': 'oklch(0.9911 0 0)',
  '--muted': 'oklch(70.5% 0.015 286.067)',
  '--accent': 'oklch(0.6204 0.195 253.83)',
  '--accent-foreground': 'oklch(0.9911 0 0)',
  '--accent-hover':
    'color-mix(in oklab, var(--accent) 90%, var(--accent-foreground) 10%)',
  '--accent-soft': 'color-mix(in oklab, var(--accent) 15%, transparent)',
  '--focus': 'var(--accent)',
  '--link': 'var(--foreground)',
  '--danger': 'oklch(0.594 0.1967 24.63)',
  '--danger-foreground': 'oklch(0.9911 0 0)',
  '--success': 'oklch(0.7329 0.1935 150.81)',
  '--success-foreground': 'oklch(0.2103 0.0059 285.89)',
  '--warning': 'oklch(0.8203 0.1388 76.34)',
  '--warning-foreground': 'oklch(0.2103 0.0059 285.89)',
  '--field-background': 'oklch(0.2103 0.0059 285.89)',
  '--field-foreground': 'oklch(0.9911 0 0)',
  '--field-placeholder': 'oklch(70.5% 0.015 286.067)',
  '--field-border': 'transparent',
  '--segment': 'oklch(0.3964 0.01 285.93)',
  '--scrollbar': 'oklch(0.9911 0 0 / 0.15)',
  '--border': 'oklch(28% 0.006 286.033)',
  '--separator': 'oklch(25% 0.006 286.033)',
  '--radius': '0.5rem',
  '--field-radius': 'calc(var(--radius) * 1.5)',
  '--spacing': '0.25rem',
  '--border-width': '1px',
  '--field-border-width': '0px',
  '--font-sans': LIGHT_DEFAULTS['--font-sans'] ?? '',
  '--font-heading': 'var(--font-sans)',
  '--font-mono': LIGHT_DEFAULTS['--font-mono'] ?? '',
  '--surface-shadow':
    '0 0 0 1px oklch(1 0 0 / 0.14), 0 1px 2px 0 oklch(0 0 0 / 0.4)',
  '--overlay-shadow':
    '0 0 1px 0 oklch(1 0 0 / 0.3) inset, 0 0 0 1px oklch(1 0 0 / 0.16), 0 12px 32px 0 oklch(0 0 0 / 0.5)',
  '--field-shadow':
    '0 0 0 1px oklch(1 0 0 / 0.14), 0 1px 2px 0 oklch(0 0 0 / 0.4)',
  '--glass-blur': '0px',
  '--background-gradient': 'none',
};

export const DEFAULT_TOKEN_VALUES: Record<ThemeTokenMode, ThemeTokenMap> = {
  light: LIGHT_DEFAULTS,
  dark: DARK_DEFAULTS,
};

export function defaultTokenValue(mode: ThemeTokenMode, token: string): string {
  return DEFAULT_TOKEN_VALUES[mode][token] ?? '';
}
