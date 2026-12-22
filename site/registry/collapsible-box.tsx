'use client';

import { type BlockStyleOf, BlockStylePreview } from 'heroui-editor';

/** The built-in look. */
export const boxCollapsible: BlockStyleOf<'collapsible'> = {
  block: 'collapsible',
  id: 'box',
  label: { en: 'Box', 'zh-CN': '方框' },
  preview: (
    <BlockStylePreview>
      <rect x="1.75" y="3" width="42.5" height="24" rx="4" />
      <path d="m7 7.5 2.5 2.5L12 7.5M17 9h18" />
      <path d="M8 16h30M8 21.5h20" strokeOpacity=".6" />
    </BlockStylePreview>
  ),
};
