import { Button } from '@heroui/react';
import { useId, useSyncExternalStore } from 'react';
import { useI18n } from '../../i18n/provider.tsx';
import { isBundledProTheme } from '../../lib/pro-themes.ts';
import type { ThemePreset } from '../../lib/theme.ts';
import { DESIGN_PRESETS, LEGACY_PRESETS } from '../../lib/theme-presets.ts';
import {
  getThemeServerSnapshot,
  getThemeSnapshot,
  subscribeTheme,
  updateTheme,
} from '../../lib/theme-store.ts';
import '../../theme-palettes/example-swatches.css';

const swatchPresets = new Set<string>(DESIGN_PRESETS);

const examplePresets = [
  ...DESIGN_PRESETS,
  ...LEGACY_PRESETS.filter((preset) => isBundledProTheme(preset)),
];

export function ThemeExamples() {
  const { t } = useI18n();
  const titleId = useId();
  const theme = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getThemeServerSnapshot
  );
  const labels = t.theme.presets;
  return (
    <section className="themes-examples" aria-labelledby={titleId}>
      <h2 id={titleId} className="themes-kicker">
        {t.themes.examples}
      </h2>
      <div className="themes-example-grid">
        {examplePresets.map((preset) => {
          const label = labels[preset] ?? preset;
          const selected = theme.preset === preset;
          return (
            <Button
              key={preset}
              size="sm"
              variant="ghost"
              className="themes-example"
              aria-pressed={selected}
              onPress={() => updateTheme({ preset: preset as ThemePreset })}
            >
              {swatchPresets.has(preset) ? (
                <img
                  className="themes-example-swatch"
                  src={`/theme-swatches/${preset}.png`}
                  alt=""
                  width={120}
                  height={28}
                />
              ) : (
                <span
                  className="themes-example-fallback"
                  data-preset={preset}
                  aria-hidden="true"
                />
              )}
              <span className="themes-example-name">{label}</span>
            </Button>
          );
        })}
      </div>
    </section>
  );
}
