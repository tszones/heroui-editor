import 'virtual:theme-catalog.css';
import { type CSSProperties, useState } from 'react';
import { Button } from 'react-aria-components';
import { formatMessage, useMessages } from '../../i18n/provider.tsx';
import { presetLabel } from '../../lib/theme.ts';
import { revealTheme } from '../../lib/theme-reveal.ts';
import { getThemeSnapshot } from '../../lib/theme-store.ts';
import { stripBounds } from '../landing/strip-bounds.ts';
import { chooseTheme } from './choose-theme.ts';
import { themeNames, useSelectedTheme } from './use-theme.ts';

const OPEN = 19;

/** On a phone the ribbon scrolls, so it starts at the theme in use. */
function showSelected(ribbon: HTMLElement) {
  const scroller = ribbon.parentElement;
  const at = themeNames.indexOf(getThemeSnapshot().preset);
  if (scroller && at >= 0)
    scroller.scrollLeft =
      (ribbon.clientWidth * (at + 0.5)) / themeNames.length -
      scroller.clientWidth / 2;
}

/**
 * While a reveal captures the old page, the browser sends every press to the
 * root element. Those that land on a strip still choose it.
 */
function catchPress(
  ribbon: HTMLElement,
  { target, clientX: x, clientY: y }: PointerEvent
) {
  if (target !== document.documentElement) return;
  const strip = [...ribbon.children].find((child) => {
    const box = child.getBoundingClientRect();
    return x >= box.left && x < box.right && y >= box.top && y < box.bottom;
  });
  const preset = strip?.getAttribute('data-preset');
  if (preset)
    void revealTheme({ preset, mode: getThemeSnapshot().mode }, { x, y });
}

function attach(ribbon: HTMLElement | null) {
  if (!ribbon) return;
  showSelected(ribbon);
  const onPress = (event: PointerEvent) => catchPress(ribbon, event);
  document.addEventListener('pointerdown', onPress);
  return () => document.removeEventListener('pointerdown', onPress);
}

/** One sheet cut into a strip per theme. The strip in use stays open. */
export function ThemeRibbon() {
  const t = useMessages();
  const { preset, resolved } = useSelectedTheme();
  const [hovered, setHovered] = useState<number | null>(null);
  const selected = themeNames.indexOf(preset);
  const active = hovered ?? (selected < 0 ? null : selected);
  return (
    <div className="ribbon-scroll">
      {/* biome-ignore lint/a11y/useSemanticElements: A named group of theme buttons, not form fields. */}
      <div
        ref={attach}
        className="ribbon"
        role="group"
        aria-label={t.themes.presets}
        onPointerLeave={() => setHovered(null)}
      >
        {themeNames.map((name, index) => {
          const { left, width } = stripBounds(
            index,
            active,
            themeNames.length,
            OPEN
          );
          const label =
            t.theme.presets[name as keyof typeof t.theme.presets] ??
            presetLabel(name);
          return (
            <Button
              key={name}
              className="ribbon-strip"
              data-preset={name}
              data-open={index === active || undefined}
              aria-pressed={name === preset}
              aria-label={formatMessage(t.poster.useTheme, { theme: label })}
              style={
                {
                  '--left': left,
                  '--width': width,
                  '--right': 100 - left - width,
                  '--center': left + width / 2,
                } as CSSProperties
              }
              onHoverStart={() => setHovered(index)}
              onFocus={() => setHovered(index)}
              onBlur={() => setHovered(null)}
              onPress={(event) => void chooseTheme(name, event)}
            >
              <span className="ribbon-sheet" data-strip={`${name}-${resolved}`}>
                <span className="ribbon-sample">
                  <b>Aa</b>
                  <span>{label}</span>
                </span>
              </span>
            </Button>
          );
        })}
      </div>
    </div>
  );
}
