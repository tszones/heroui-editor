import { Switch } from '@heroui/react';
import { Palette } from 'lucide-react';
import { useId, useSyncExternalStore } from 'react';
import { Link } from 'wouter';
import { useMessages } from '../i18n/provider.tsx';
import {
  getThemeServerSnapshot,
  getThemeSnapshot,
  subscribeTheme,
  updateTheme,
} from '../lib/theme-store.ts';
import { ModeOptions, PresetOptions } from './theme-options.tsx';

/**
 * The theme popover body loads when the trigger opens or is hovered, so the
 * radio group and switch stay out of every page's first download.
 */
export function ThemeSettings({ onNavigate }: { onNavigate: () => void }) {
  const t = useMessages();
  const state = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getThemeServerSnapshot
  );
  const presetId = useId();
  const modeId = useId();
  return (
    <>
      <ModeOptions name={modeId} mode={state.mode} />
      <div className="theme-divider" aria-hidden="true" />
      <PresetOptions name={presetId} preset={state.preset} />
      <div className="theme-divider" aria-hidden="true" />
      <Switch
        size="sm"
        className="theme-vibrant"
        isSelected={state.vibrant === true}
        onChange={(selected) => updateTheme({ vibrant: selected })}
        aria-label={t.theme.vibrant}
      >
        <Switch.Content className="theme-vibrant-content">
          <span>{t.theme.vibrant}</span>
          <Switch.Control>
            <Switch.Thumb />
          </Switch.Control>
        </Switch.Content>
      </Switch>
      <Link
        href="/themes"
        className="theme-guide-link"
        aria-label={t.theme.editTheme}
        onClick={onNavigate}
      >
        <Palette aria-hidden="true" className="size-3.5" />
        {t.theme.editTheme}
      </Link>
    </>
  );
}
