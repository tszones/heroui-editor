'use client';

import { type BlockStyleOf, BlockStylePreview } from 'heroui-editor';

/** One card per row. In a narrow column each card lists its cells with labels. */
export const cardRowsTable: BlockStyleOf<'table'> = {
  block: 'table',
  id: 'card-rows',
  label: { en: 'Card rows', 'zh-CN': '卡片行' },
  preview: (
    <BlockStylePreview>
      <rect x="1.75" y="1.75" width="42.5" height="7" rx="3" />
      <rect x="1.75" y="11.5" width="42.5" height="7" rx="3" />
      <rect x="1.75" y="21.25" width="42.5" height="7" rx="3" />
    </BlockStylePreview>
  ),
  className: [
    '@container',
    '[&_table]:border-spacing-y-2',
    '[&_:is(td,th)]:border-e-0',
    '[&_tr:first-of-type>th]:border-b-0 [&_tr:first-of-type>th]:bg-transparent [&_tr:first-of-type>th]:py-0 [&_tr:first-of-type>th]:text-xs [&_tr:first-of-type>th]:font-medium [&_tr:first-of-type>th]:text-muted',
    '[&_tr:not(:first-of-type)>*]:border-y [&_tr:not(:first-of-type)>*]:bg-surface',
    '[&_tr:not(:first-of-type)>:first-child]:rounded-s-xl [&_tr:not(:first-of-type)>:first-child]:border-s [&_tr:not(:first-of-type)>:first-child]:font-medium',
    '[&_tr:not(:first-of-type)>:last-child]:rounded-e-xl [&_tr:not(:first-of-type)>:last-child]:border-e',
    '[&_[data-table-total]]:border-t-0',
    '@max-xl:[&_table]:flex @max-xl:[&_table]:flex-col',
    '@max-xl:[&_:is(tr,td,[data-table-totals],[data-table-totals]>div,[data-table-total])]:block',
    '@max-xl:[&_colgroup]:hidden @max-xl:[&_table]:[--table-fill:transparent]',
    '@max-xl:[&_tr:first-of-type]:mb-2 @max-xl:[&_tr:first-of-type]:flex @max-xl:[&_tr:first-of-type]:gap-3 @max-xl:[&_tr:first-of-type]:overflow-x-auto',
    '@max-xl:[&_tr:first-of-type>th]:min-w-0 @max-xl:[&_tr:first-of-type>th]:text-start!',
    '@max-xl:[&_:is(tr:not(:first-of-type),[data-table-totals])]:mb-2 @max-xl:[&_:is(tr:not(:first-of-type),[data-table-totals])]:rounded-xl @max-xl:[&_:is(tr:not(:first-of-type),[data-table-totals])]:border @max-xl:[&_:is(tr:not(:first-of-type),[data-table-totals])]:border-separator @max-xl:[&_:is(tr:not(:first-of-type),[data-table-totals])]:bg-surface @max-xl:[&_:is(tr:not(:first-of-type),[data-table-totals])]:py-1.5',
    '@max-xl:[&_:is(tr:not(:first-of-type)>*,[data-table-total])]:grid @max-xl:[&_:is(tr:not(:first-of-type)>*,[data-table-total])]:max-w-none @max-xl:[&_:is(tr:not(:first-of-type)>*,[data-table-total])]:grid-cols-[minmax(4rem,1fr)_2fr] @max-xl:[&_:is(tr:not(:first-of-type)>*,[data-table-total])]:gap-3 @max-xl:[&_:is(tr:not(:first-of-type)>*,[data-table-total])]:rounded-none! @max-xl:[&_:is(tr:not(:first-of-type)>*,[data-table-total])]:border-0! @max-xl:[&_:is(tr:not(:first-of-type)>*,[data-table-total])]:text-end @max-xl:[&_:is(tr:not(:first-of-type)>*,[data-table-total])]:bg-transparent! @max-xl:[&_:is(tr:not(:first-of-type)>*,[data-table-total])]:py-1',
    '@max-xl:[&_:is(tr:not(:first-of-type)>*,[data-table-total])]:before:text-start @max-xl:[&_:is(tr:not(:first-of-type)>*,[data-table-total])]:before:font-normal @max-xl:[&_:is(tr:not(:first-of-type)>*,[data-table-total])]:before:text-muted @max-xl:[&_:is(tr:not(:first-of-type)>*,[data-table-total])]:before:content-[attr(data-label)]',
    '@max-xl:[&_[data-table-total]:empty]:hidden',
  ].join(' '),
};
