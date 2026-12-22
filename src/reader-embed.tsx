'use client';

import { useState } from 'react';
import { embedClasses } from './block-classes.ts';
import type { MediaSource } from './embed-url.ts';
import { EmbedLink, StaticEmbed } from './reader-embed-static.tsx';

/** Figma and X are contacted only after the reader asks for the preview. */
export function EmbedOnRequest({
  source,
  loadLabel,
}: {
  source: MediaSource;
  loadLabel: string;
}) {
  const [loaded, setLoaded] = useState(false);
  if (loaded) return <StaticEmbed source={source} preview />;
  return (
    <div className={embedClasses.box}>
      <div className={embedClasses.row}>
        <EmbedLink url={source.url} />
        <div
          className={`${embedClasses.actions} [@media(scripting:none)]:hidden`}
        >
          <button
            type="button"
            data-slot="button"
            className="button button--sm button--secondary"
            onClick={() => setLoaded(true)}
          >
            {loadLabel} ({source.provider})
          </button>
        </div>
      </div>
    </div>
  );
}
