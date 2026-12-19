import { ColorSlider, Label } from '@heroui/react';
import { useId, useSyncExternalStore } from 'react';
import { useI18n } from '../../i18n/provider.tsx';
import {
  accentEdit,
  backgroundEdit,
  defaultAccentChroma,
  defaultAccentHue,
  defaultAccentLightness,
  defaultBackgroundLightness,
  hueFromSliderValue,
  hueSliderColor,
  type ThemeTokenMode,
  tokenChroma,
  tokenHue,
  tokenLightness,
} from '../../lib/theme-editor.ts';
import {
  getCustomThemeServerSnapshot,
  getCustomThemeSnapshot,
  setCustomThemeTokens,
  subscribeCustomTheme,
} from '../../lib/theme-editor-store.ts';
import { FontChoices, RadiusChoices } from './theme-core-choices.tsx';

function Slider({
  id,
  label,
  value,
  min,
  max,
  step,
  display,
  swatch,
  className,
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  swatch?: string;
  className?: string;
  onChange: (value: number) => void;
}) {
  return (
    <label className="themes-slider" htmlFor={id}>
      <span className="themes-field-label">{label}</span>
      <span className="themes-slider-value">{display}</span>
      {swatch ? (
        <span
          className="themes-token-swatch"
          style={{ backgroundColor: swatch }}
          aria-hidden="true"
        />
      ) : (
        <span className="themes-slider-gap" aria-hidden="true" />
      )}
      <input
        id={id}
        className={className ?? 'themes-range'}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </label>
  );
}

function HueSlider({
  hue,
  onChange,
}: {
  hue: number;
  onChange: (hue: number) => void;
}) {
  const { t } = useI18n();
  return (
    <ColorSlider
      aria-label={t.themes.hue}
      channel="hue"
      className="themes-hue"
      colorSpace="hsl"
      value={hueSliderColor(hue)}
      onChange={(value) => onChange(hueFromSliderValue(value, hue))}
    >
      <Label>{t.themes.hue}</Label>
      <ColorSlider.Output />
      <ColorSlider.Track>
        <ColorSlider.Thumb />
      </ColorSlider.Track>
    </ColorSlider>
  );
}

function AccentSliders({
  mode,
  hue,
  chroma,
  lightness,
}: {
  mode: ThemeTokenMode;
  hue: number;
  chroma: number;
  lightness: number;
}) {
  const { t } = useI18n();
  const chromaId = useId();
  const lightnessId = useId();
  const apply = (next: { h?: number; c?: number; l?: number }) =>
    setCustomThemeTokens(
      mode,
      accentEdit(mode, next.h ?? hue, next.c ?? chroma, next.l ?? lightness)
    );
  return (
    <div className="themes-core-group">
      <p className="themes-field-label">{t.themes.accentColor}</p>
      <HueSlider hue={hue} onChange={(value) => apply({ h: value })} />
      <Slider
        id={chromaId}
        label={t.themes.chroma}
        value={Math.round(chroma * 100)}
        min={6}
        max={20}
        step={1}
        display={(Math.round(chroma * 100) / 100).toFixed(2)}
        onChange={(value) => apply({ c: value / 100 })}
      />
      <Slider
        id={lightnessId}
        label={t.themes.lightness}
        value={Math.round(lightness * 100)}
        min={40}
        max={85}
        step={1}
        display={`${Math.round(lightness * 100)}`}
        onChange={(value) => apply({ l: value / 100 })}
      />
    </div>
  );
}

export function ThemeCoreControls({ mode }: { mode: ThemeTokenMode }) {
  const { t } = useI18n();
  const titleId = useId();
  const baseId = useId();
  const custom = useSyncExternalStore(
    subscribeCustomTheme,
    getCustomThemeSnapshot,
    getCustomThemeServerSnapshot
  );
  const values = custom[mode];
  const hue = tokenHue(values['--accent'] ?? '', defaultAccentHue(mode));
  const chroma = tokenChroma(
    values['--accent'] ?? '',
    defaultAccentChroma(mode)
  );
  const accentLight = tokenLightness(
    values['--accent'] ?? '',
    defaultAccentLightness(mode)
  );
  const base = tokenLightness(
    values['--background'] ?? '',
    defaultBackgroundLightness(mode)
  );
  return (
    <section className="themes-core" aria-labelledby={titleId}>
      <h2 id={titleId} className="themes-kicker">
        {t.themes.adjust}
      </h2>
      <AccentSliders
        mode={mode}
        hue={hue}
        chroma={chroma}
        lightness={accentLight}
      />
      <Slider
        id={baseId}
        label={t.themes.base}
        value={Math.round(base * 100)}
        min={8}
        max={99}
        step={1}
        display={`${Math.round(base * 100)}`}
        swatch="var(--background)"
        className="themes-range themes-range-background"
        onChange={(value) =>
          setCustomThemeTokens(mode, backgroundEdit(value / 100, hue))
        }
      />
      <FontChoices mode={mode} value={values['--font-sans'] ?? ''} />
      <RadiusChoices mode={mode} value={values['--radius'] ?? ''} />
    </section>
  );
}
