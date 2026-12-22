'use client';

import { type BlockStyleOf, BlockStylePreview } from 'heroui-editor';

/** For long tables: the header row and the first column stay in view. */
export const zebraTable: BlockStyleOf<'table'> = {
  block: 'table',
  id: 'zebra',
  label: { en: 'Zebra', 'zh-CN': '斑马纹' },
  preview: (
    <BlockStylePreview>
      <path
        d="M2 2h42v6H2zM2 16h42v6H2z"
        fill="currentColor"
        fillOpacity=".3"
        stroke="none"
      />
      <path
        d="M4 12h8M18 12h10M34 12h8M4 26h8M18 26h10M34 26h8"
        strokeOpacity=".6"
      />
    </BlockStylePreview>
  ),
  className: [
    'max-h-120 overflow-y-auto rounded-xl bg-surface mask-none! [--table-fill:var(--surface)]',
    '[&_:is(td,th)]:border-0',
    '[&_tr:nth-of-type(even)]:bg-surface-secondary [&_tr:nth-of-type(even)>*]:bg-surface-secondary',
    '[&_tr:nth-of-type(odd)>th]:bg-surface',
    '[&_tr:first-of-type>*]:sticky [&_tr:first-of-type>*]:top-0 [&_tr:first-of-type>*]:z-2 [&_tr:first-of-type>*]:bg-default!',
    '[&_:is(td,th):first-child]:sticky [&_:is(td,th):first-child]:start-0 [&_:is(td,th):first-child]:z-1',
    '[&_tr:first-of-type>:first-child]:z-3',
    '[&_tr:nth-of-type(odd)>td:first-child]:bg-surface',
  ].join(' '),
};
