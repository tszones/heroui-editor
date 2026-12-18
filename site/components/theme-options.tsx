import { Radio, RadioGroup } from '@heroui/react';
import { Monitor, Moon, Sun } from 'lucide-react';
import { useMessages } from '../i18n/provider.tsx';
import { THEME_MODES, type ThemeMode, type ThemePreset } from '../lib/theme.ts';
import { DESIGN_PRESETS } from '../lib/theme-presets.ts';
import { updateTheme } from '../lib/theme-store.ts';

const modeIcons: Record<ThemeMode, typeof Sun> = {
  light: Sun,
  dark: Moon,
  system: Monitor,
};

export function PresetOptions({
  name,
  preset,
}: {
  name: string;
  preset: ThemePreset;
}) {
  const t = useMessages();
  return (
    <RadioGroup
      name={name}
      value={preset}
      onChange={(value) => updateTheme({ preset: value as ThemePreset })}
      orientation="horizontal"
      aria-label={t.theme.legendTheme}
      className="theme-fieldset theme-preset-grid"
    >
      {DESIGN_PRESETS.map((id) => (
        <Radio key={id} value={id} className="theme-swatch-option">
          <Radio.Content className="theme-swatch-content">
            <img
              className="theme-swatch"
              data-preset={id}
              src={`/theme-swatches/${id}.png`}
              alt=""
              width={40}
              height={40}
            />
            <span className="theme-swatch-label">{t.theme.presets[id]}</span>
          </Radio.Content>
        </Radio>
      ))}
    </RadioGroup>
  );
}

export function ModeOptions({ name, mode }: { name: string; mode: ThemeMode }) {
  const t = useMessages();
  return (
    <RadioGroup
      name={name}
      value={mode}
      onChange={(value) => updateTheme({ mode: value as ThemeMode })}
      orientation="horizontal"
      aria-label={t.theme.legendAppearance}
      className="theme-fieldset theme-mode-row"
    >
      {THEME_MODES.map((id) => {
        const Icon = modeIcons[id];
        return (
          <Radio key={id} value={id} className="theme-mode-option">
            <Radio.Content className="theme-mode-content">
              <Icon aria-hidden="true" className="size-3.5" />
              <span>{t.theme.modes[id]}</span>
            </Radio.Content>
          </Radio>
        );
      })}
    </RadioGroup>
  );
}
