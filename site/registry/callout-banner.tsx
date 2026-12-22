'use client';

import { BlockStylePreview, type CalloutBlockStyle } from 'heroui-editor';

/** Full color and centered, for the one thing nobody should miss. */
export const bannerCallout: CalloutBlockStyle = {
  block: 'callout',
  id: 'banner',
  label: { en: 'Banner', 'zh-CN': '横幅' },
  preview: (
    <BlockStylePreview>
      <rect
        x="1"
        y="3"
        width="44"
        height="24"
        rx="5"
        fill="currentColor"
        stroke="none"
      />
      <g stroke="var(--overlay)">
        <circle cx="23" cy="10" r="2.75" />
        <path d="M11 17h24M16 22h14" />
      </g>
    </BlockStylePreview>
  ),
  className: [
    'flex flex-col items-center gap-1 rounded-2xl bg-(--callout) px-6 py-4 text-center font-medium text-(--callout-foreground)',
    // Accents such as the blue of HeroUI are too light for small white text.
    'data-[callout=info]:bg-(--accent-text) data-[callout=info]:text-(--background)',
    'data-[callout=neutral]:bg-[color-mix(in_oklab,var(--callout)_88%,var(--foreground))]',
    // The red of most themes is too light for small white text.
    'supports-[color:light-dark(red,red)]:data-[callout=danger]:bg-[color-mix(in_oklab,var(--callout)_75%,light-dark(var(--foreground),var(--background)))]',
    'supports-[color:light-dark(red,red)]:data-[callout=danger]:text-[light-dark(var(--background),var(--foreground))]',
    '[&>[data-callout-head]]:flex [&>[data-callout-head]]:max-w-full [&>[data-callout-head]]:flex-col [&>[data-callout-head]]:items-center [&>[data-callout-head]]:text-lg',
    '[&_a]:text-inherit [&>[data-callout-body]]:w-full',
  ].join(' '),
};
