'use client';

import { type BlockStyleOf, BlockStylePreview } from 'heroui-editor';

/** The built-in look. */
export const plainNumber: BlockStyleOf<'number'> = {
  block: 'number',
  id: 'plain',
  label: { en: 'Plain', 'zh-CN': '简洁' },
  preview: (
    <BlockStylePreview>
      <path
        d="M5 5.5 7 4v6M5 13.5h3l-3 4h3M5 21.5h3l-1.5 2.25A1.5 1.5 0 1 1 5 26"
        strokeWidth="1.25"
      />
      <path d="M15 7h26M15 15.5h20M15 24h23" strokeOpacity=".6" />
    </BlockStylePreview>
  ),
};
