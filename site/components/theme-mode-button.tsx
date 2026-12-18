/*! HeroUI docs mode glyphs, Apache-2.0; adapted 2026-12-17. See ../../THIRD_PARTY_NOTICES.md. */
import { Button } from '@heroui/react';
import { createElement, useSyncExternalStore } from 'react';
import { formatMessage, useMessages } from '../i18n/provider.tsx';
import { cn } from '../lib/cn.ts';
import type { ThemeMode } from '../lib/theme.ts';
import {
  getThemeServerSnapshot,
  getThemeSnapshot,
  subscribeTheme,
  updateTheme,
} from '../lib/theme-store.ts';

const nextMode: Record<ThemeMode, ThemeMode> = {
  system: 'dark',
  dark: 'light',
  light: 'system',
};
const paths: Record<ThemeMode, string> = {
  system:
    'M12 3H4a1.5 1.5 0 0 0-1.5 1.5v4A1.5 1.5 0 0 0 4 10h8a1.5 1.5 0 0 0 1.5-1.5v-4A1.5 1.5 0 0 0 12 3M4 1.5a3 3 0 0 0-3 3v4a3 3 0 0 0 3 3h3.25V13h-2.5a.75.75 0 0 0 0 1.5h6.5a.75.75 0 0 0 0-1.5h-2.5v-1.5H12a3 3 0 0 0 3-3v-4a3 3 0 0 0-3-3z',
  dark: 'M8 13.5a5.5 5.5 0 0 0 2.263-10.514 5.5 5.5 0 0 1-7.278 7.278A5.5 5.5 0 0 0 8 13.5M1.045 8.795a7.001 7.001 0 1 0 7.75-7.75l-.028-.003A7 7 0 0 0 8 1c-.527 0-.59.842-.185 1.18a4 4 0 0 1 .342.322A4 4 0 1 1 2.18 7.814C1.842 7.41 1 7.474 1 8a7 7 0 0 0 .045.794',
  light:
    'M8 3a.75.75 0 0 1-.75-.75V.75a.75.75 0 0 1 1.5 0v1.5A.75.75 0 0 1 8 3m0 7.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5M8 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8m-.75 3.25a.75.75 0 0 0 1.5 0v-1.5a.75.75 0 0 0-1.5 0zM13 8a.75.75 0 0 1 .75-.75h1.5a.75.75 0 0 1 0 1.5h-1.5A.75.75 0 0 1 13 8M.75 7.25a.75.75 0 0 0 0 1.5h1.5a.75.75 0 0 0 0-1.5zm10.786-2.786a.75.75 0 0 1 0-1.06l1.06-1.06a.75.75 0 0 1 1.06 1.06l-1.06 1.06a.75.75 0 0 1-1.06 0m-9.193 8.132a.75.75 0 0 0 1.06 1.06l1.062-1.06a.75.75 0 0 0-1.061-1.06zm9.193-1.06a.75.75 0 0 1 1.06 0l1.06 1.06a.75.75 0 0 1-1.06 1.06l-1.06-1.06a.75.75 0 0 1 0-1.06M3.404 2.343a.75.75 0 0 0-1.06 1.06l1.06 1.061a.75.75 0 1 0 1.06-1.06z',
};
export function ThemeModeButton({ className }: { className?: string }) {
  const state = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getThemeServerSnapshot
  );
  const t = useMessages();
  const next = nextMode[state.mode];
  const label = formatMessage(t.theme.cycleMode, {
    mode: t.theme.modes[state.mode],
    next: t.theme.modes[next],
  });
  return (
    <Button
      isIconOnly
      size="sm"
      variant="ghost"
      className={cn('header-mode-button', className)}
      aria-label={label}
      render={(domProps) =>
        createElement('button', { ...domProps, type: 'button', title: label })
      }
      onPress={() => updateTheme({ mode: next })}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 16 16"
        className="size-3.5"
        fill="currentColor"
      >
        <path fillRule="evenodd" clipRule="evenodd" d={paths[state.mode]} />
      </svg>
    </Button>
  );
}
