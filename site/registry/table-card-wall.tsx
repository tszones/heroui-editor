'use client';

import { type BlockStyleOf, BlockStylePreview } from 'heroui-editor';

/** One card per row, as many side by side as fit. The first cell is its title. */
export const cardWallTable: BlockStyleOf<'table'> = {
  block: 'table',
  id: 'card-wall',
  label: { en: 'Card wall', 'zh-CN': '卡片墙' },
  preview: (
    <BlockStylePreview>
      <rect x="1.75" y="1.75" width="12" height="12" rx="3" />
      <rect x="17" y="1.75" width="12" height="12" rx="3" />
      <rect x="32.25" y="1.75" width="12" height="12" rx="3" />
      <rect x="1.75" y="16.25" width="12" height="12" rx="3" />
      <rect x="17" y="16.25" width="12" height="12" rx="3" />
      <rect x="32.25" y="16.25" width="12" height="12" rx="3" />
    </BlockStylePreview>
  ),
  className: [
    // A frozen column means nothing among cards.
    '[--table-fill:transparent]',
    '[&_table]:grid [&_table]:grid-cols-[repeat(auto-fill,minmax(min(13rem,100%),1fr))] [&_table]:gap-3',
    '[&_colgroup]:hidden [&_caption]:col-span-full',
    '[&_:is(tr,td,th)]:border-0 [&_:is(td,th)]:min-w-0 [&_:is(td,th)]:max-w-none [&_:is(td,th)]:py-1 [&_th]:bg-transparent',
    '[&_tr:first-of-type]:col-span-full [&_tr:first-of-type]:flex [&_tr:first-of-type]:gap-3 [&_tr:first-of-type]:overflow-x-auto',
    '[&_tr:first-of-type>*]:px-0 [&_tr:first-of-type>*]:text-xs [&_tr:first-of-type>*]:font-medium [&_tr:first-of-type>*]:text-muted',
    '[&_tr:not(:first-of-type)]:flex [&_tr:not(:first-of-type)]:flex-col [&_tr:not(:first-of-type)]:rounded-2xl [&_tr:not(:first-of-type)]:bg-surface [&_tr:not(:first-of-type)]:py-3 [&_tr:not(:first-of-type)]:shadow-surface',
    '[&_tr:not(:first-of-type)>*]:px-4',
    '[&_tr:not(:first-of-type)>:first-child]:pb-2 [&_tr:not(:first-of-type)>:first-child]:text-base [&_tr:not(:first-of-type)>:first-child]:font-semibold [&_tr:not(:first-of-type)>:first-child]:text-start!',
    '[&_tr:not(:first-of-type)>:not(:first-child)]:grid [&_tr:not(:first-of-type)>:not(:first-child)]:grid-cols-[auto_1fr] [&_tr:not(:first-of-type)>:not(:first-child)]:gap-3 [&_tr:not(:first-of-type)>:not(:first-child)]:text-end',
    '[&_tr:not(:first-of-type)>:not(:first-child)]:before:text-start [&_tr:not(:first-of-type)>:not(:first-child)]:before:text-muted [&_tr:not(:first-of-type)>:not(:first-child)]:before:content-[attr(data-label)]',
    '[&_[data-table-totals]]:col-span-full [&_[data-table-totals]]:block [&_[data-table-totals]>div]:flex [&_[data-table-totals]>div]:flex-wrap [&_[data-table-totals]>div]:gap-x-6',
    '[&_[data-table-total]]:flex [&_[data-table-total]]:gap-2 [&_[data-table-total]]:border-0 [&_[data-table-total]]:px-1 [&_[data-table-total]]:py-0 [&_[data-table-total]:empty]:hidden',
    '[&_[data-table-total][data-numeric]]:before:font-normal [&_[data-table-total][data-numeric]]:before:text-muted [&_[data-table-total][data-numeric]]:before:content-[attr(data-label)]',
  ].join(' '),
};
