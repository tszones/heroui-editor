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
    <fieldset className="theme-fieldset">
      <legend className="sr-only">{t.theme.legendTheme}</legend>
      <div className="theme-preset-grid">
        {DESIGN_PRESETS.map((id) => {
          const active = preset === id;
          return (
            <label
              key={id}
              className="theme-swatch-option"
              data-selected={active || undefined}
            >
              <input
                type="radio"
                name={name}
                value={id}
                checked={active}
                onChange={() => updateTheme({ preset: id })}
                className="theme-radio"
              />
              <img
                className="theme-swatch"
                data-preset={id}
                src={`/theme-swatches/${id}.png`}
                alt=""
                width={40}
                height={40}
              />
              <span className="theme-swatch-label">{t.theme.presets[id]}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

export function ModeOptions({ name, mode }: { name: string; mode: ThemeMode }) {
  const t = useMessages();
  return (
    <fieldset className="theme-fieldset">
      <legend className="sr-only">{t.theme.legendAppearance}</legend>
      <div className="theme-mode-row">
        {THEME_MODES.map((id) => {
          const active = mode === id;
          const Icon = modeIcons[id];
          return (
            <label
              key={id}
              className="theme-mode-option"
              data-selected={active || undefined}
            >
              <input
                type="radio"
                name={name}
                value={id}
                checked={active}
                onChange={() => updateTheme({ mode: id })}
                className="theme-radio"
              />
              <Icon aria-hidden="true" className="size-3.5" />
              <span>{t.theme.modes[id]}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
