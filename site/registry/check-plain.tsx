'use client';

import { type BlockStyleOf, BlockStylePreview } from 'heroui-editor';

/** The built-in look. */
export const plainCheck: BlockStyleOf<'check'> = {
  block: 'check',
  id: 'plain',
  label: { en: 'Plain', 'zh-CN': '简洁' },
  preview: (
    <BlockStylePreview>
      <rect x="4" y="4" width="6" height="6" rx="1.5" />
      <rect x="4" y="12.5" width="6" height="6" rx="1.5" fill="currentColor" />
      <rect x="4" y="21" width="6" height="6" rx="1.5" />
      <path d="M16 7h24M16 15.5h18M16 24h21" strokeOpacity=".6" />
    </BlockStylePreview>
  ),
};
