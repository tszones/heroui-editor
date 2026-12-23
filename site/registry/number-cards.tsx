'use client';

import { type BlockStyleOf, BlockStylePreview } from 'heroui-editor';

/** Cards side by side. More than fit scroll and snap into place. */
export const cardsNumber: BlockStyleOf<'number'> = {
  block: 'number',
  id: 'cards',
  label: { en: 'Cards', 'zh-CN': '卡片' },
  preview: (
    <BlockStylePreview>
      <rect x="1.75" y="4" width="17" height="22" rx="3" />
      <rect x="22.5" y="4" width="17" height="22" rx="3" />
      <path d="M44.25 4v22" />
      <path d="M6 9.5h2.5M26.75 9.5h2.5" strokeWidth="2.5" />
      <path d="M6 16h8M6 20.5h5M26.75 16h8M26.75 20.5h5" strokeOpacity=".6" />
    </BlockStylePreview>
  ),
  className: [
    'my-4! first:mt-0! last:mb-0! grid list-none snap-x snap-mandatory auto-cols-[minmax(13rem,1fr)] grid-flow-col gap-3 overflow-x-auto overscroll-x-contain pb-2 [scrollbar-width:thin]',
    '[&>li:not([role],.list-none)]:row-start-1 [&>.list-none]:row-start-2 [&>.list-none]:px-4 [&>li:not([role],.list-none)]:snap-start [&>li:not([role],.list-none)]:rounded-xl [&>li:not([role],.list-none)]:border [&>li:not([role],.list-none)]:border-separator [&>li:not([role],.list-none)]:bg-surface [&>li:not([role],.list-none)]:p-4 [&>li:not([role],.list-none)]:text-surface-foreground [&>li:not([role],.list-none)]:wrap-anywhere',
    '[&>li:not([role],.list-none)]:before:mb-1.5 [&>li:not([role],.list-none)]:before:block [&>li:not([role],.list-none)]:before:text-2xl [&>li:not([role],.list-none)]:before:font-semibold [&>li:not([role],.list-none)]:before:text-(--accent-text) [&>li:not([role],.list-none)]:before:tabular-nums [&>li:not([role],.list-none)]:before:content-[counter(list-item,var(--list-numbering,decimal))]',
  ].join(' '),
};
