'use client';

import { type BlockStyleOf, BlockStylePreview } from 'heroui-editor';

/** The table of papers and reports: a title and three rules, no columns. */
export const threeLineTable: BlockStyleOf<'table'> = {
  block: 'table',
  id: 'three-line',
  label: { en: 'Three lines', 'zh-CN': '三线表' },
  preview: (
    <BlockStylePreview>
      <path d="M2 3h42M2 27h42" strokeWidth="2.25" />
      <path d="M2 10.5h42" />
      <path
        d="M6 16.5h7M19 16.5h8M33 16.5h7M6 21.5h7M19 21.5h8M33 21.5h7"
        strokeOpacity=".5"
      />
    </BlockStylePreview>
  ),
  className: [
    '@container @max-xl:[&_caption]:text-start! [&_:is(td,th,[data-table-total])]:border-e-0 [&_:is(td,th,[data-table-total])]:py-1.5',
    '[&_:is(td,th)]:border-b-0 [&_th]:bg-transparent',
    '[&_caption]:text-center!',
    '[&_caption]:border-foreground [&_caption]:border-b-2',
    '[&_table:not(:has(caption))_tr:first-of-type>*]:border-t-2 [&_table:not(:has(caption))_tr:first-of-type>*]:border-t-foreground',
    '[&_tr:first-of-type>*]:border-b! [&_tr:first-of-type>*]:border-b-foreground!',
    '[&_table]:border-b-2 [&_table]:border-foreground',
    '[&_[data-table-total]]:border-foreground/40',
  ].join(' '),
  asksCaption: true,
};
