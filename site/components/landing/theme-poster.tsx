import 'virtual:theme-strips.css';
import themes from 'virtual:theme-strips';
import { type CSSProperties, type PointerEvent, useState } from 'react';
import { Button } from 'react-aria-components';
import { formatMessage, useMessages } from '../../i18n/provider.tsx';
import { presetLabel } from '../../lib/theme.ts';
import { revealTheme } from '../../lib/theme-reveal.ts';
import { PosterDocument } from './poster-document.tsx';
import { type Script, useStage } from './stage.ts';
import { StageToggle } from './stage-toggle.tsx';
import { stripBounds } from './strip-bounds.ts';
import '../../pages/landing-poster.css';

function posterScript(setActive: (index: number | null) => void): Script {
  return async ({ wait }) => {
    await wait(1600);
    for (let index = 0; index < themes.length; index += 1) {
      setActive(index);
      await wait(2300);
    }
    setActive(null);
    await wait(900);
  };
}

type Point = { x: number; y: number };

function pressPoint(event: Point & { target: Element }): Point {
  const box = event.target.getBoundingClientRect();
  return { x: box.left + event.x, y: box.top + event.y };
}

/** While the old page is captured, a resting pointer is reported as leaving. */
function hasLeft({ currentTarget, clientX, clientY }: PointerEvent): boolean {
  const { left, right, top, bottom } = currentTarget.getBoundingClientRect();
  return (
    clientX <= left || clientX >= right || clientY <= top || clientY >= bottom
  );
}

export function ThemePoster() {
  const t = useMessages();
  const [active, setActive] = useState<number | null>(null);
  const stage = useStage(posterScript(setActive));
  return (
    <div className="poster-frame">
      {/* biome-ignore lint/a11y/useSemanticElements: A named group of theme buttons, not form fields. */}
      <div
        ref={stage.ref}
        className="poster"
        role="group"
        aria-label={t.poster.label}
        onPointerLeave={(event) => {
          if (hasLeft(event)) setActive(null);
        }}
      >
        {themes.map((theme, index) => {
          const { left } = stripBounds(index, active, themes.length);
          return (
            <div
              key={theme.preset}
              className="poster-layer"
              data-strip={`${theme.preset}-${theme.mode}`}
              style={
                { '--left': `${left}%`, '--index': index } as CSSProperties
              }
              aria-hidden="true"
              inert
            >
              <PosterDocument />
            </div>
          );
        })}
        {themes.map((theme, index) => {
          const { left, width } = stripBounds(index, active, themes.length);
          const name =
            t.theme.presets[theme.preset as keyof typeof t.theme.presets] ??
            presetLabel(theme.preset);
          return (
            <Button
              key={theme.preset}
              className="poster-strip"
              data-strip={`${theme.preset}-${theme.mode}`}
              data-active={index === active || undefined}
              style={
                {
                  '--left': `${left}%`,
                  '--right': `${100 - left - width}%`,
                  '--center': `${left + width / 2}cqw`,
                } as CSSProperties
              }
              aria-label={formatMessage(t.poster.useTheme, { theme: name })}
              onHoverStart={() => setActive(index)}
              onFocus={() => setActive(index)}
              onBlur={() => setActive(null)}
              onPress={(event) => void revealTheme(theme, pressPoint(event))}
            >
              <span>{name}</span>
            </Button>
          );
        })}
      </div>
      <StageToggle stage={stage} />
    </div>
  );
}
