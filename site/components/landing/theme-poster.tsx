import 'virtual:theme-strips.css';
import themes from 'virtual:theme-strips';
import { useState } from 'react';
import { formatMessage, useMessages } from '../../i18n/provider.tsx';
import { presetLabel } from '../../lib/theme.ts';
import { PosterDocument } from './poster-document.tsx';
import '../../pages/landing-poster.css';

/** One complete document; selecting a theme changes the entire preview. */
export function ThemePoster() {
  const { poster, theme: labels } = useMessages();
  const [active, setActive] = useState(0);
  const theme = themes[active] ?? themes[0];
  return (
    <section className="poster-frame" aria-labelledby="poster-heading">
      <div className="poster-heading">
        <h2 id="poster-heading">{poster.label}</h2>
        <div
          className="poster-options"
          role="group"
          aria-label={poster.themeOptions}
        >
          {themes.map((entry, index) => {
            const preset =
              labels.presets[entry.preset as keyof typeof labels.presets] ??
              presetLabel(entry.preset);
            // Use the resolved strip, including its mode when a palette is reused.
            const name = `${preset} ${labels.modes[entry.mode]}`;
            return (
              <button
                key={`${entry.preset}-${entry.mode}`}
                type="button"
                className="poster-option"
                aria-label={formatMessage(poster.useTheme, { theme: name })}
                aria-pressed={active === index}
                onClick={() => setActive(index)}
              >
                {name}
              </button>
            );
          })}
        </div>
      </div>
      <div className="poster">
        <div
          className="poster-layer"
          data-strip={`${theme.preset}-${theme.mode}`}
        >
          <PosterDocument />
        </div>
      </div>
    </section>
  );
}
