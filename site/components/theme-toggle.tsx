/*! @license HeroUI documentation portions: Copyright 2025 NextUI Inc.
 * Apache-2.0; modified for HeroUI Editor. See ../../THIRD_PARTY_NOTICES.md.
 */
import { Button, Tooltip } from '@heroui/react';

import { Moon, Sun } from 'lucide-react';
import { useState } from 'react';

type Theme = 'light' | 'dark';

const STORAGE_KEY = 'heroui-editor-theme';

function readTheme(): Theme {
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
}

function applyTheme(theme: Theme): void {
  const root = document.documentElement;
  root.classList.remove('light', 'dark');
  root.classList.add(theme);
  root.dataset.theme = theme;
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // The active theme still works when storage is unavailable.
  }
}

export function ThemeToggle({ className }: { className?: string }) {
  const [theme, setTheme] = useState<Theme>(readTheme);

  const next = theme === 'dark' ? 'light' : 'dark';

  return (
    <Tooltip delay={600}>
      <Button
        isIconOnly
        size="sm"
        variant="ghost"
        aria-label={`Switch to ${next} theme`}
        className={className}
        onPress={() => {
          applyTheme(next);
          setTheme(next);
        }}
      >
        {theme === 'dark' ? (
          <Moon className="size-4" />
        ) : (
          <Sun className="size-4" />
        )}
      </Button>
      <Tooltip.Content>Switch to {next} theme</Tooltip.Content>
    </Tooltip>
  );
}
