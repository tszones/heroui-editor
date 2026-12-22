'use client';

import {
  type SlashMenuItem,
  TriggerMenuList,
  TriggerMenuOption,
  TriggerMenuPopover,
  useSlashMenu,
} from 'heroui-editor';
import type { ReactNode } from 'react';

const headings: Record<string, string> = {
  h1: 'text-2xl font-semibold tracking-tight',
  h2: 'text-xl font-semibold tracking-tight',
  h3: 'text-lg font-semibold',
  h4: 'text-base font-semibold',
};
const markers: Record<string, (index: number) => ReactNode> = {
  bullet: () => '•',
  number: (index) => `${index + 1}.`,
  check: (index) => (
    <span
      className={`block size-3.5 rounded-sm border border-border ${index ? '' : 'border-accent bg-accent'}`}
    />
  ),
};
const widths = ['w-2/3', 'w-full', 'w-1/2'];

function Lines({ marker }: { marker?: (index: number) => ReactNode }) {
  return (
    <div className="flex w-full flex-col gap-3">
      {widths.map((width, index) => (
        <div key={width} className="flex items-center gap-2.5 text-sm">
          {marker?.(index)}
          <span className={`h-2 rounded-full bg-default ${width}`} />
        </div>
      ))}
    </div>
  );
}

/** What the block will look like, drawn with the theme's own colors. */
function Sample({ id, icon: Icon, label }: SlashMenuItem) {
  if (headings[id]) return <p className={headings[id]}>{label}</p>;
  if (markers[id]) return <Lines marker={markers[id]} />;
  if (id === 'paragraph') return <p className="text-base">{label}</p>;
  if (id === 'quote' || id === 'pullQuote')
    return (
      <div className="w-full border-s-2 border-foreground ps-3">
        <Lines />
      </div>
    );
  if (id === 'code')
    return (
      <pre className="w-full rounded-lg bg-default p-3 font-mono text-xs">
        {'const page = 1;\nopen(page);'}
      </pre>
    );
  if (id === 'table')
    return (
      <div className="grid w-full grid-cols-3 overflow-hidden rounded-lg border border-border">
        {['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i'].map((cell, index) => (
          <span
            key={cell}
            className={`h-6 border border-separator ${index < 3 ? 'bg-default' : ''}`}
          />
        ))}
      </div>
    );
  if (id === 'divider') return <hr className="w-full border-border" />;
  return (
    <Icon
      aria-hidden="true"
      strokeWidth={1.25}
      className="size-14 text-muted"
    />
  );
}

/** Names on the left, the block itself on the right. */
export function PreviewSlashMenu() {
  const { active, items } = useSlashMenu();
  return (
    <TriggerMenuPopover
      data-editor-overlay=""
      className="flex h-80 overflow-hidden rounded-xl border border-separator bg-overlay text-overlay-foreground shadow-overlay"
    >
      <TriggerMenuList className="w-46 overflow-y-auto overscroll-contain p-1.5 [scrollbar-width:thin]">
        {items.map((item) => (
          <TriggerMenuOption
            key={item.id}
            item={item}
            className="flex min-h-8 cursor-default items-center rounded-md px-2.5 text-sm data-active:bg-default data-active:font-medium pointer-coarse:min-h-10"
          >
            <span className="truncate">{item.label}</span>
          </TriggerMenuOption>
        ))}
      </TriggerMenuList>
      <div className="flex w-56 flex-col border-s border-separator p-4 max-sm:w-36">
        <div aria-hidden="true" className="grid flex-1 place-items-center">
          {active ? <Sample {...active} /> : null}
        </div>
        <p className="flex justify-between text-sm font-medium">
          {active?.label}
          <kbd dir="auto" className="font-mono text-xs text-muted">
            {active?.hint}
          </kbd>
        </p>
      </div>
    </TriggerMenuPopover>
  );
}
