import { Button, Popover } from '@heroui/react';
import { useMessages } from '../../i18n/provider.tsx';
import {
  accentEdit,
  backgroundEdit,
  formatOklch,
  hueTrack,
  parseOklch,
  type ThemeTokenMap,
  type ThemeTokenMode,
} from '../../lib/theme-editor.ts';
import { setCustomThemeTokens } from '../../lib/theme-editor-store.ts';
import { LiveSlider } from './live-slider.tsx';
import { useVisibleTokens } from './use-theme.ts';

const FALLBACK = { l: 0.6, c: 0.15, h: 254 };

/** Reads a colour, following a value that only points at another variable. */
function readColor(tokens: ThemeTokenMap, name: string) {
  const value = tokens[name] ?? '';
  const target = /^var\((--[\w-]+)\)$/.exec(value)?.[1];
  return parseOklch((target && tokens[target]) || value) ?? FALLBACK;
}

function paint(patch: ThemeTokenMap) {
  const { style } = document.documentElement;
  for (const [name, value] of Object.entries(patch))
    style.setProperty(name, value);
}

/** Paints straight onto the page during a drag, then stores the result. */
function liveEdit<T>(mode: ThemeTokenMode, edit: (value: T) => ThemeTokenMap) {
  return {
    onPreview: (value: T) => paint(edit(value)),
    onCommit: (value: T) => setCustomThemeTokens(mode, edit(value)),
  };
}

/** A black or white accent has no colour to turn, so a new hue brings one. */
function hueEdit(mode: ThemeTokenMode, hue: number, c: number, l: number) {
  return c < 0.04
    ? accentEdit(mode, hue, 0.17, 0.62)
    : accentEdit(mode, hue, c, l);
}

export function AccentControl() {
  const { themes: t } = useMessages();
  const { mode, tokens } = useVisibleTokens();
  const { l, c, h } = readColor(tokens, '--accent');
  return (
    <div className="dock-item dock-accent">
      <span className="dock-label">{t.accentColor}</span>
      <LiveSlider
        label={t.hue}
        value={Math.round(h)}
        min={0}
        max={360}
        track={hueTrack()}
        thumb="var(--accent)"
        format={(value) => `${value}°`}
        {...liveEdit(mode, (value: number) => hueEdit(mode, value, c, l))}
      />
      <Popover>
        <Button
          isIconOnly
          variant="ghost"
          className="accent-swatch"
          aria-label={t.accentDetail}
        >
          <span />
        </Button>
        <Popover.Content placement="top" offset={12} className="accent-popover">
          <Popover.Dialog aria-label={t.accentDetail}>
            <span className="dock-label">{t.chroma}</span>
            <LiveSlider
              label={t.chroma}
              value={Math.round(c * 100)}
              min={6}
              max={20}
              track={`linear-gradient(to right, ${formatOklch(l, 0.02, h)}, ${formatOklch(l, 0.2, h)})`}
              thumb="var(--accent)"
              format={(value) => (value / 100).toFixed(2)}
              {...liveEdit(mode, (value: number) =>
                accentEdit(mode, h, value / 100, l)
              )}
            />
            <span className="dock-label">{t.lightness}</span>
            <LiveSlider
              label={t.lightness}
              value={Math.round(l * 100)}
              min={40}
              max={85}
              track={`linear-gradient(to right, ${formatOklch(0.4, c, h)}, ${formatOklch(0.85, c, h)})`}
              thumb="var(--accent)"
              format={(value) => `${value}%`}
              {...liveEdit(mode, (value: number) =>
                accentEdit(mode, h, c, value / 100)
              )}
            />
          </Popover.Dialog>
        </Popover.Content>
      </Popover>
    </div>
  );
}

export function BaseControl() {
  const { themes: t } = useMessages();
  const { mode, tokens } = useVisibleTokens();
  const { l } = readColor(tokens, '--background');
  const { h } = readColor(tokens, '--accent');
  return (
    <div className="dock-item dock-base">
      <span className="dock-label">{t.base}</span>
      <LiveSlider
        label={t.base}
        value={Math.round(l * 100)}
        min={8}
        max={99}
        track={`linear-gradient(to right, ${formatOklch(0.08, 0.012, h)}, ${formatOklch(0.99, 0.01, h)})`}
        thumb="var(--background)"
        format={(value) => `${value}%`}
        {...liveEdit(mode, (value: number) => backgroundEdit(value / 100, h))}
      />
    </div>
  );
}
