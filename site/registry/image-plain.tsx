'use client';

import { type BlockStyleOf, BlockStylePreview } from 'heroui-editor';

/** The built-in look. */
export const plainImage: BlockStyleOf<'image'> = {
  block: 'image',
  id: 'plain',
  label: { en: 'Plain', 'zh-CN': '原样' },
  preview: (
    <BlockStylePreview>
      <rect x="4" y="3" width="38" height="24" rx="4" />
      <circle cx="14" cy="10.5" r="2.5" />
      <path d="m5 24 10-8 7 5.5 8-9 11.5 10.5" />
    </BlockStylePreview>
  ),
};
