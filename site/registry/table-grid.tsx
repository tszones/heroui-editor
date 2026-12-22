'use client';

import { type BlockStyleOf, BlockStylePreview } from 'heroui-editor';

export const gridTable: BlockStyleOf<'table'> = {
  block: 'table',
  id: 'grid',
  label: { en: 'Grid', 'zh-CN': '网格' },
  preview: (
    <BlockStylePreview>
      <path
        d="M2 11V6a4 4 0 0 1 4-4h34a4 4 0 0 1 4 4v5Z"
        fill="currentColor"
        fillOpacity=".25"
        stroke="none"
      />
      <rect x="1.75" y="1.75" width="42.5" height="26.5" rx="4" />
      <path d="M2 11h42M2 19.5h42M16 2v26M30 2v26" />
    </BlockStylePreview>
  ),
  className: [
    'rounded-lg border border-separator bg-surface [--table-fill:var(--surface)]',
    '[&_tr:last-child>*]:border-b-0',
  ].join(' '),
};
