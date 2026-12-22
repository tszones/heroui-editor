'use client';

import { type BlockStyleOf, BlockStylePreview } from 'heroui-editor';

/** Rules between rows only, flush with the text. The row under the pointer is tinted. */
export const linesTable: BlockStyleOf<'table'> = {
  block: 'table',
  id: 'lines',
  label: { en: 'Lines', 'zh-CN': '横线' },
  preview: (
    <BlockStylePreview>
      <path d="M2 5h42" />
      <path d="M2 15h42M2 25h42" strokeOpacity=".5" />
    </BlockStylePreview>
  ),
  className: [
    '[&_:is(td,th,[data-table-total])]:border-e-0',
    '[&_:is(td,th,[data-table-total])]:first:ps-0',
    '[&_:is(td,th,[data-table-total])]:last:pe-0',
    '[&_tr:first-child>th]:border-foreground/30 [&_tr:first-child>th]:py-2 [&_tr:first-child>th]:text-xs [&_tr:first-child>th]:font-medium [&_tr:first-child>th]:text-muted',
    '[&_th]:bg-transparent',
    '[&_tr>*]:transition-colors [&_tr>*]:motion-reduce:transition-none',
    '[&_tr:not(:first-child):hover>*]:bg-default/60',
  ].join(' '),
};
