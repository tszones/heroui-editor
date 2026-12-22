/*! @license HeroUI documentation portions: Copyright 2025 NextUI Inc.
 * Apache-2.0; modified for HeroUI Editor. See ../../THIRD_PARTY_NOTICES.md.
 */
import { Popover, Switch } from '@heroui/react';
import { ChevronDown, Palette } from 'lucide-react';
import { useId, useState, useSyncExternalStore } from 'react';
import { Link } from 'wouter';
import { useI18n } from '../i18n/provider.tsx';
import { cn } from '../lib/cn.ts';
import { presetLabel } from '../lib/theme.ts';
import {
  getThemeServerSnapshot,
  getThemeSnapshot,
  subscribeTheme,
  updateTheme,
} from '../lib/theme-store.ts';
import { ModeOptions, PresetOptions } from './theme-options.tsx';

export function ThemeSwitcher({
  className,
  compact = false,
  hideLabelOnMobile = false,
}: {
  className?: string;
  compact?: boolean;
  hideLabelOnMobile?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const { t } = useI18n();
  const state = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getThemeServerSnapshot
  );
  const presetId = useId();
  const modeId = useId();
  return (
    <Popover isOpen={open} onOpenChange={setOpen}>
      <Popover.Trigger
        className={cn('theme-trigger', className)}
        aria-label={t.theme.designTheme}
        title={`${t.theme.presets[state.preset as keyof typeof t.theme.presets] ?? presetLabel(state.preset)} — ${t.theme.modes[state.mode]}`}
        data-compact={compact || hideLabelOnMobile || undefined}
      >
        <img
          className="theme-trigger-swatch"
          src={`/theme-swatches/${['default', 'sky', 'lavender', 'mint', 'netflix', 'uber', 'spotify', 'coinbase', 'airbnb', 'discord', 'rabbit'].includes(state.preset) ? state.preset : 'default'}.png`}
          alt=""
          width={18}
          height={18}
        />
        <ChevronDown aria-hidden="true" className="theme-trigger-chevron" />
      </Popover.Trigger>
      <Popover.Content
        placement="bottom end"
        offset={8}
        crossOffset={10}
        className="theme-popover"
      >
        <Popover.Dialog
          aria-label={t.theme.designTheme}
          className="theme-dialog"
        >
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
            onClick={() => setOpen(false)}
          >
            <Palette aria-hidden="true" className="size-3.5" />
            {t.theme.editTheme}
          </Link>
        </Popover.Dialog>
      </Popover.Content>
    </Popover>
  );
}
